// admin.js - the Admin dashboard. Three tabs:
//   Courses            - add, edit, delete courses; sections and capacity
//   Students & override - see a student's record, force-enroll
//   Records & holds    - place or remove holds, reset the demo data

var state = loadState();
var user = requireLogin(state);

// Only admins may be here. A student is sent to the catalog.
if (user !== null && user.role !== "admin") {
  location.href = "catalog.html";
}
showNav(user, "admin.html");
showFooter();

// What the page remembers while it is open:
var currentTab = "courses";          // which tab is showing
var editingCourseId = null;          // the course being edited (null = none)
var selectedStudentId = "u-100";     // the student chosen in the Students tab

var DAY_OPTIONS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var DEPARTMENTS = ["CS", "MATH", "HUM", "SCI"];
var LEVELS = [100, 200, 300, 400];


// ---------- small helpers ----------

// Makes the <option> tags of a drop-down list. "chosen" is the one that
// should be pre-selected.
function makeOptions(values, chosen) {
  var html = "";
  for (var i = 0; i < values.length; i++) {
    var selected = "";
    if (values[i] === chosen) {
      selected = " selected";
    }
    html = html + "<option" + selected + ">" + values[i] + "</option>";
  }
  return html;
}

// "10:30" (from a time box) becomes 630 (minutes after midnight).
function timeToMinutes(text) {
  var parts = text.split(":");
  return Number(parts[0]) * 60 + Number(parts[1]);
}

// Gets the value of a form field by its id.
function field(id) {
  return document.getElementById(id).value;
}

// Save the data, show a message and redraw the dashboard.
function done(message, kind) {
  saveState(state);
  showToast(message, kind);
  showDashboard();
}


// ---------- drawing: Courses tab ----------

function coursesTabHtml() {
  var html = '<div class="stack">';

  // --- table of all courses ---
  html = html + '<div class="card"><table class="table">';
  html = html + '<thead><tr><th>Code</th><th>Title</th><th>Hours</th><th>Sections</th><th>Enrolled</th><th></th></tr></thead><tbody>';
  for (var i = 0; i < state.courses.length; i++) {
    var c = state.courses[i];
    var courseSections = getCourseSections(state, c.id);
    var enrolled = 0;
    for (var j = 0; j < courseSections.length; j++) {
      enrolled = enrolled + countEnrolled(state, courseSections[j].id);
    }
    html = html + '<tr>';
    html = html + '<td><b>' + c.code + '</b></td>';
    html = html + '<td>' + c.title + '<div class="muted small">' + c.instructor + ' - ' + c.dept + ' ' + c.level + '</div></td>';
    html = html + '<td>' + c.credits + '</td>';
    html = html + '<td>' + courseSections.length + '</td>';
    html = html + '<td>' + enrolled + '</td>';
    html = html + '<td class="right">';
    html = html + '<button class="btn btn-quiet btn-sm" onclick="onEditCourse(\'' + c.id + '\')">Edit</button> ';
    html = html + '<button class="btn btn-danger btn-sm" onclick="onDeleteCourse(\'' + c.id + '\')">Delete</button>';
    html = html + '</td></tr>';
  }
  html = html + '</tbody></table></div>';

  html = html + courseFormHtml();
  if (editingCourseId !== null) {
    html = html + sectionsEditorHtml(editingCourseId);
  }
  html = html + '</div>';
  return html;
}

// The "Add a course" / "Edit a course" form.
function courseFormHtml() {
  var c = null;
  if (editingCourseId !== null) {
    c = findById(state.courses, editingCourseId);
  }

  // Empty values when adding, the course's own values when editing.
  var code = "";
  var title = "";
  var dept = "CS";
  var level = 100;
  var credits = 3;
  var instructor = "";
  var description = "";
  var prerequisites = "None";
  var heading = "Add a course";
  var codeLocked = "";
  var buttonText = "Add course";
  var cancelButton = "";
  if (c !== null) {
    code = c.code;
    title = c.title;
    dept = c.dept;
    level = c.level;
    credits = c.credits;
    instructor = c.instructor;
    description = c.description;
    prerequisites = c.prerequisites;
    heading = "Edit " + c.code;
    codeLocked = " disabled"; // the code cannot be changed when editing
    buttonText = "Save changes";
    cancelButton = '<button class="btn btn-ghost btn-sm" type="button" onclick="onCancelEdit()">Cancel</button>';
  }

  var html = '<div class="card"><h3>' + heading + '</h3>';
  html = html + '<form class="stack" onsubmit="onSaveCourse(event)">';
  html = html + '<div class="form-row">';
  html = html + '  <div class="field"><label>Code</label><input class="input" id="f-code" required placeholder="CS450" value="' + code + '"' + codeLocked + '></div>';
  html = html + '  <div class="field"><label>Title</label><input class="input" id="f-title" required placeholder="Course title" value="' + title + '"></div>';
  html = html + '</div>';
  html = html + '<div class="form-row">';
  html = html + '  <div class="field"><label>Department</label><select class="select" id="f-dept">' + makeOptions(DEPARTMENTS, dept) + '</select></div>';
  html = html + '  <div class="field"><label>Level</label><select class="select" id="f-level">' + makeOptions(LEVELS, level) + '</select></div>';
  html = html + '  <div class="field"><label>Credit hours</label><input class="input" id="f-credits" type="number" min="1" max="6" required value="' + credits + '"></div>';
  html = html + '</div>';
  html = html + '<div class="field"><label>Instructor</label><input class="input" id="f-instructor" required placeholder="Dr. ..." value="' + instructor + '"></div>';
  html = html + '<div class="field"><label>Prerequisites (information only)</label><input class="input" id="f-prereq" value="' + prerequisites + '"></div>';
  html = html + '<div class="field"><label>Description</label><textarea class="input" id="f-description" rows="2" placeholder="One line about the course">' + description + '</textarea></div>';
  html = html + '<div class="row"><button class="btn btn-sm" type="submit">' + buttonText + '</button>' + cancelButton + '</div>';
  html = html + '</form></div>';
  return html;
}

// The "Sections & capacity" card, shown while a course is being edited.
function sectionsEditorHtml(courseId) {
  var courseSections = getCourseSections(state, courseId);
  var html = '<div class="card"><h3>Sections &amp; capacity</h3>';

  for (var i = 0; i < courseSections.length; i++) {
    var s = courseSections[i];
    html = html + '<div class="list-row">';
    html = html + '  <div class="grow">';
    html = html + '    <div class="t">Section ' + sectionNumber(s.id) + ' - ' + formatDays(s.days) + ' ' + formatTime(s.start) + ' to ' + formatTime(s.end) + ' - ' + s.room + '</div>';
    html = html + '    <div class="s">' + countEnrolled(state, s.id) + ' enrolled - ' + getWaitlist(state, s.id).length + ' waitlisted</div>';
    html = html + '  </div>';
    html = html + '  <div class="row">';
    html = html + '    <input class="input narrow" type="number" min="0" id="cap-' + s.id + '" value="' + s.capacity + '">';
    html = html + '    <button class="btn btn-quiet btn-sm" onclick="onSaveCapacity(\'' + s.id + '\')">Save</button>';
    html = html + '  </div>';
    html = html + '</div>';
    // Activity diagram "Capacity": Add student? Yes -> add the student to this section.
    html = html + '<div class="list-row"><div class="grow s">Add a student to this section</div><div class="row">';
    html = html + '<select class="select" id="add-' + s.id + '">' + studentOptionsHtml() + '</select>';
    html = html + '<button class="btn btn-quiet btn-sm" onclick="onAddStudent(\'' + s.id + '\')">Add student</button>';
    html = html + '</div></div>';
  }

  // The form for a new section: one checkbox per day.
  html = html + '<form class="stack" style="margin-top:16px" onsubmit="onAddSection(event)">';
  html = html + '<b>Add a section</b><div class="row">';
  for (var d = 0; d < DAY_OPTIONS.length; d++) {
    html = html + '<label class="chip"><input type="checkbox" name="days" value="' + DAY_OPTIONS[d] + '"> ' + DAY_OPTIONS[d] + '</label>';
  }
  html = html + '</div>';
  html = html + '<div class="form-row">';
  html = html + '  <div class="field"><label>Start</label><input class="input" id="s-start" type="time" required value="10:00"></div>';
  html = html + '  <div class="field"><label>End</label><input class="input" id="s-end" type="time" required value="11:30"></div>';
  html = html + '  <div class="field"><label>Room</label><input class="input" id="s-room" required placeholder="B101"></div>';
  html = html + '  <div class="field"><label>Capacity</label><input class="input" id="s-capacity" type="number" min="1" required value="30"></div>';
  html = html + '</div>';
  html = html + '<div><button class="btn btn-sm" type="submit">Add section</button></div>';
  html = html + '</form></div>';
  return html;
}


// The <option> tags with every student (used by the "Add student" drop-down).
function studentOptionsHtml() {
  var all = getStudents(state);
  var options = "";
  for (var i = 0; i < all.length; i++) {
    options = options + '<option value="' + all[i].id + '">' + all[i].name + '</option>';
  }
  return options;
}

// ---------- drawing: Students tab ----------

function studentsTabHtml() {
  var student = findById(state.users, selectedStudentId);
  var allStudents = getStudents(state);
  var hold = findHold(state, student.id);

  var html = '<div class="stack">';

  // --- choose a student ---
  var options = "";
  for (var i = 0; i < allStudents.length; i++) {
    var selected = "";
    if (allStudents[i].id === student.id) {
      selected = " selected";
    }
    options = options + '<option value="' + allStudents[i].id + '"' + selected + '>' + allStudents[i].name + ' (' + allStudents[i].email + ')</option>';
  }
  var holdBadge = '<span class="badge badge-success">Clear</span>';
  if (hold !== null) {
    holdBadge = '<span class="badge badge-accent">On hold</span>';
  }
  html = html + '<div class="card"><div class="form-row">';
  html = html + '  <div class="field"><label>Student record</label><select class="select" onchange="onPickStudent(this.value)">' + options + '</select></div>';
  html = html + '  <div class="row">';
  html = html + '    <span class="badge">GPA ' + calculateGpa(state, student.id).toFixed(2) + '</span>';
  html = html + '    <span class="badge">' + finishedHours(state, student.id) + ' finished hrs</span>';
  html = html + '    <span class="badge">' + registeredHours(state, student.id) + ' registered hrs</span>';
  html = html + holdBadge;
  html = html + '  </div>';
  html = html + '</div></div>';

  // --- the student's registered sections, each with a Remove button ---
  var mine = getStudentSections(state, student.id);
  html = html + '<div class="card"><h3>Registered sections</h3>';
  if (mine.length === 0) {
    html = html + '<p class="empty">No registrations.</p>';
  }
  for (i = 0; i < mine.length; i++) {
    var c = findById(state.courses, mine[i].courseId);
    html = html + '<div class="list-row"><div class="grow">';
    html = html + '<div class="t">' + c.code + ' - ' + c.title + '</div>';
    html = html + '<div class="s">' + formatDays(mine[i].days) + ' - ' + formatTime(mine[i].start) + ' to ' + formatTime(mine[i].end) + ' - ' + mine[i].room + '</div>';
    html = html + '</div><button class="btn btn-danger btn-sm" onclick="onAdminDrop(\'' + mine[i].id + '\')">Remove</button></div>';
  }

  // --- waitlisted sections ---
  var queuedHtml = "";
  for (i = 0; i < state.waitlists.length; i++) {
    var w = state.waitlists[i];
    if (w.studentId !== student.id) {
      continue;
    }
    var ws = findById(state.sections, w.sectionId);
    if (ws === null) {
      continue;
    }
    var wc = findById(state.courses, ws.courseId);
    queuedHtml = queuedHtml + '<div class="list-row"><div class="grow"><div class="t">' + wc.code + ' - ' + wc.title + '</div>';
    queuedHtml = queuedHtml + '<div class="s">' + formatDays(ws.days) + ' - ' + formatTime(ws.start) + ' to ' + formatTime(ws.end) + '</div></div>';
    queuedHtml = queuedHtml + '<button class="btn btn-danger btn-sm" onclick="onAdminLeaveWaitlist(\'' + ws.id + '\')">Remove</button></div>';
  }
  if (queuedHtml !== "") {
    html = html + '<h3 style="margin-top:16px">Waitlisted</h3>' + queuedHtml;
  }

  // --- completed courses ---
  var completedText = "";
  for (i = 0; i < state.completed.length; i++) {
    if (state.completed[i].studentId === student.id) {
      if (completedText !== "") {
        completedText = completedText + " - ";
      }
      completedText = completedText + state.completed[i].courseId + " (" + state.completed[i].grade + ")";
    }
  }
  if (completedText === "") {
    completedText = "Nothing completed yet.";
  }
  html = html + '<h3 style="margin-top:16px">Completed</h3><p class="muted">' + completedText + '</p>';
  html = html + '</div>';

  // --- force-enroll (override) ---
  var sectionOptions = "";
  for (i = 0; i < state.sections.length; i++) {
    var s = state.sections[i];
    var sc = findById(state.courses, s.courseId);
    sectionOptions = sectionOptions + '<option value="' + s.id + '">' + sc.code + ' section ' + sectionNumber(s.id) + ' - ' +
      formatDays(s.days) + ' ' + formatTime(s.start) + ' - ' + countEnrolled(state, s.id) + '/' + s.capacity + '</option>';
  }
  html = html + '<div class="card"><h3>Force-enroll (override)</h3>';
  html = html + '<p class="muted">Skips every validation check on purpose, including capacity.</p>';
  html = html + '<form class="form-row" style="margin-top:14px" onsubmit="onForceEnroll(event)">';
  html = html + '  <div class="field"><label>Section</label><select class="select" id="force-section">' + sectionOptions + '</select></div>';
  html = html + '  <button class="btn btn-sm" type="submit">Force-enroll ' + student.name.split(" ")[0] + '</button>';
  html = html + '</form></div>';

  html = html + '</div>';
  return html;
}


// ---------- drawing: Holds tab ----------

function holdsTabHtml() {
  var html = '<div class="stack">';

  // --- active holds ---
  var activeHolds = [];
  for (var a = 0; a < state.holds.length; a++) {
    if (state.holds[a].isActive !== false) {
      activeHolds.push(state.holds[a]);
    }
  }
  html = html + '<div class="card"><h3>Active holds</h3>';
  if (activeHolds.length === 0) {
    html = html + '<p class="empty">No holds. Every student can register.</p>';
  }
  for (var i = 0; i < activeHolds.length; i++) {
    var h = activeHolds[i];
    var student = findById(state.users, h.studentId);
    html = html + '<div class="list-row"><div class="grow">';
    html = html + '<div class="t">' + student.name + ' - ' + h.type + ' hold</div><div class="s">' + h.reason + '</div></div>';
    html = html + '<button class="btn btn-sm" onclick="onRemoveHold(\'' + h.studentId + '\')">Remove hold</button></div>';
  }
  html = html + '</div>';

  // --- place a new hold ---
  var allStudents = getStudents(state);
  var options = "";
  for (i = 0; i < allStudents.length; i++) {
    options = options + '<option value="' + allStudents[i].id + '">' + allStudents[i].name + ' (' + allStudents[i].email + ')</option>';
  }
  html = html + '<div class="card"><h3>Place a hold</h3>';
  html = html + '<form class="stack" onsubmit="onPlaceHold(event)">';
  html = html + '<div class="field"><label>Student</label><select class="select" id="hold-student">' + options + '</select></div>';
  html = html + '<div class="field"><label>Type</label><select class="select" id="hold-type">' + makeOptions(["Financial", "Academic", "Administrative"], "Financial") + '</select></div>';
  html = html + '<div class="field"><label>Reason</label><input class="input" id="hold-reason" required placeholder="e.g. Unpaid tuition balance"></div>';
  html = html + '<div><button class="btn btn-sm" type="submit">Place hold</button></div>';
  html = html + '</form></div>';

  // --- reset ---
  html = html + '<div class="card"><h3>Demo tools</h3>';
  html = html + '<p class="muted">Restore every table to the starting demo data.</p>';
  html = html + '<button class="btn btn-ghost btn-sm" style="margin-top:14px" onclick="onResetDemo()">Reset demo data</button></div>';

  html = html + '</div>';
  return html;
}


// ---------- drawing: the whole dashboard ----------

function showDashboard() {
  var html = '<div class="tabs">';
  html = html + makeTabButton("courses", "Courses");
  html = html + makeTabButton("students", "Students &amp; override");
  html = html + makeTabButton("holds", "Records &amp; holds");
  html = html + '</div><div style="margin-top:16px">';

  if (currentTab === "courses") {
    html = html + coursesTabHtml();
  } else if (currentTab === "students") {
    html = html + studentsTabHtml();
  } else {
    html = html + holdsTabHtml();
  }
  html = html + '</div>';

  document.getElementById("admin").innerHTML = html;
}

function makeTabButton(tabName, label) {
  var cssClass = "";
  if (tabName === currentTab) {
    cssClass = "on";
  }
  return '<button class="' + cssClass + '" onclick="onTabClicked(\'' + tabName + '\')">' + label + '</button>';
}


// ---------- what happens when the admin clicks or submits ----------

function onTabClicked(tabName) {
  currentTab = tabName;
  showDashboard();
}

function onPickStudent(studentId) {
  selectedStudentId = studentId;
  showDashboard();
}

// "Edit" button in the courses table. Clicking again closes the editor.
function onEditCourse(courseId) {
  if (editingCourseId === courseId) {
    editingCourseId = null;
  } else {
    editingCourseId = courseId;
  }
  showDashboard();
}

function onCancelEdit() {
  editingCourseId = null;
  showDashboard();
}

// "Delete" button. confirm() shows a yes/no box.
function onDeleteCourse(courseId) {
  var c = findById(state.courses, courseId);
  var sure = confirm("Delete " + c.code + " - " + c.title + "? This removes it from every schedule and waitlist.");
  if (sure === false) {
    return;
  }
  var result = deleteCourse(state, courseId);
  if (editingCourseId === courseId) {
    editingCourseId = null;
  }
  done(result.reason, "ok");
}

// The course form was submitted: update the course, or add a new one.
function onSaveCourse(event) {
  event.preventDefault();

  // Activity diagram "Add / update course": Data valid? No -> show error.
  var problem = checkCourseData(field("f-code").trim(), field("f-title").trim(), Number(field("f-credits")), field("f-instructor").trim());
  if (problem !== "") {
    showToast(problem, "err");
    return;
  }

  var prereq = field("f-prereq").trim();
  if (prereq === "") {
    prereq = "None";
  }

  if (editingCourseId !== null) {
    // --- editing: change the fields of the existing course ---
    var c = findById(state.courses, editingCourseId);
    c.title = field("f-title").trim();
    c.dept = field("f-dept");
    c.level = Number(field("f-level"));
    c.credits = Number(field("f-credits"));
    c.instructor = field("f-instructor").trim();
    c.description = field("f-description").trim();
    c.prerequisites = prereq;
    done(c.code + " updated.", "ok");
    return;
  }

  // --- adding: make a brand new course ---
  var code = field("f-code").trim().toUpperCase();
  if (findById(state.courses, code) !== null) {
    showToast(code + " already exists.", "err");
    return;
  }
  state.courses.push({
    id: code,
    code: code,
    title: field("f-title").trim(),
    dept: field("f-dept"),
    level: Number(field("f-level")),
    credits: Number(field("f-credits")),
    instructor: field("f-instructor").trim(),
    description: field("f-description").trim(),
    prerequisites: prereq,
    semester: state.term
  });
  editingCourseId = code; // open the editor so a section can be added
  done(code + " added. Add a section so students can register.", "ok");
}

// "Save" next to a section's capacity.
function onSaveCapacity(sectionId) {
  var newCapacity = field("cap-" + sectionId);
  var result = adjustCapacity(state, sectionId, newCapacity);
  done(result.reason + describePromotion(state, result.promotion), "ok");
}

// The "Add a section" form was submitted.
function onAddSection(event) {
  event.preventDefault();

  // Collect the days whose checkbox is ticked.
  var days = [];
  var boxes = document.getElementsByName("days");
  for (var i = 0; i < boxes.length; i++) {
    if (boxes[i].checked) {
      days.push(boxes[i].value);
    }
  }
  if (days.length === 0) {
    showToast("Pick at least one day.", "err");
    return;
  }

  var number = getCourseSections(state, editingCourseId).length + 1;
  var course = findById(state.courses, editingCourseId);
  state.sections.push({
    id: "S-" + editingCourseId + "-" + number,
    courseId: editingCourseId,
    days: days,
    start: timeToMinutes(field("s-start")),
    end: timeToMinutes(field("s-end")),
    room: field("s-room").trim(),
    instructor: course.instructor,
    capacity: Number(field("s-capacity")),
    enrolledCount: 0,
    term: state.term
  });
  done("Section " + number + " added to " + editingCourseId + ".", "ok");
}

// "Remove" next to one of the selected student's sections.
function onAdminDrop(sectionId) {
  var result = dropCourse(state, selectedStudentId, sectionId);
  var message = result.reason;
  if (result.ok) {
    message = message + describePromotion(state, result.promotion);
  }
  var kind = "err";
  if (result.ok) {
    kind = "ok";
  }
  done(message, kind);
}

// "Remove" next to a waitlisted section: take the student off that waitlist.
function onAdminLeaveWaitlist(sectionId) {
  var result = leaveWaitlist(state, selectedStudentId, sectionId);
  done(result.reason, "ok");
}

// "Add student" in the capacity editor. Same override as Force-enroll.
function onAddStudent(sectionId) {
  var studentId = field("add-" + sectionId);
  var result = forceEnroll(state, studentId, sectionId);
  var kind = "err";
  if (result.ok) {
    kind = "ok";
  }
  done(result.reason, kind);
}

function onForceEnroll(event) {
  event.preventDefault();
  var result = forceEnroll(state, selectedStudentId, field("force-section"));
  var kind = "err";
  if (result.ok) {
    kind = "ok";
  }
  done(result.reason, kind);
}

function onRemoveHold(studentId) {
  // The hold row stays in the list with isActive set to false, so the record
  // still shows the hold was placed (Hold.isActive in the class diagram).
  for (var i = 0; i < state.holds.length; i++) {
    if (state.holds[i].studentId === studentId) {
      state.holds[i].isActive = false;
    }
  }
  done("Hold removed. The student can register again.", "ok");
}

function onPlaceHold(event) {
  event.preventDefault();
  var studentId = field("hold-student");
  if (findHold(state, studentId) !== null) {
    showToast("That student already has a hold.", "err");
    return;
  }
  state.holds.push({
    id: "h-" + Date.now(),
    studentId: studentId,
    type: field("hold-type"),
    reason: field("hold-reason").trim(),
    placedBy: user.id,
    at: new Date().toISOString(),
    isActive: true
  });
  var student = findById(state.users, studentId);
  done("Hold placed on " + student.name + ". Their registration is now blocked.", "ok");
}

function onResetDemo() {
  var sure = confirm("Reset all data to the starting demo data?");
  if (sure === false) {
    return;
  }
  state = resetDemo();
  editingCourseId = null;
  showToast("Demo data restored.", "ok");
  showDashboard();
}

showDashboard();
