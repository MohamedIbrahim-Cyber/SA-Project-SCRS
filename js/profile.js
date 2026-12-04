// profile.js - the Profile page: GPA, finished and remaining hours,
// current courses, waitlists and completed courses.

var state = loadState();
var user = requireLogin(state);
showNav(user, "profile.html");
showFooter();


function showProfile() {
  var gpaValue = calculateGpa(state, user.id);
  var finished = finishedHours(state, user.id);
  var registered = registeredHours(state, user.id);

  // Remaining = whole program - finished - currently registered (never below 0).
  var remaining = user.programHours - finished - registered;
  if (remaining < 0) {
    remaining = 0;
  }
  // Progress bar percentage.
  var percent = Math.round(((finished + registered) / user.programHours) * 100);
  if (percent > 100) {
    percent = 100;
  }

  var hold = findHold(state, user.id);
  var roleText = "Student";
  if (user.role === "admin") {
    roleText = "Administrator";
  }
  var holdBadge = '<span class="badge badge-success">Record clear</span>';
  if (hold !== null) {
    holdBadge = '<span class="badge badge-accent">Hold: ' + hold.reason + '</span>';
  }

  var html = "";

  // ----- header -----
  html = html + '<div class="row between">';
  html = html + '  <div class="row">';
  html = html + '    <span class="avatar big">' + getInitials(user.name) + '</span>';
  html = html + '    <div><h1 class="page-title">' + user.name + '</h1>';
  html = html + '    <p class="muted">' + user.email + ' - ' + roleText + '</p></div>';
  html = html + '  </div>';
  html = html + holdBadge;
  html = html + '</div>';

  // ----- three number boxes -----
  html = html + '<div class="grid grid-3" style="margin-top:24px">';
  html = html + '  <div class="card stat"><span class="value">' + gpaValue.toFixed(2) + '</span><span class="label">GPA</span></div>';
  html = html + '  <div class="card stat"><span class="value">' + finished + ' / ' + user.programHours + '</span><span class="label">Finished hours</span></div>';
  html = html + '  <div class="card stat"><span class="value">' + remaining + '</span><span class="label">Remaining hours</span></div>';
  html = html + '</div>';

  // ----- progress bar -----
  html = html + '<div class="card" style="margin-top:16px">';
  html = html + '  <div class="row between"><b>Program progress</b>';
  html = html + '  <span class="muted">' + (finished + registered) + ' of ' + user.programHours + ' hours (' + registered + ' in progress)</span></div>';
  html = html + '  <div class="progress"><div class="progress-fill" style="width:' + percent + '%"></div></div>';
  html = html + '</div>';

  html = html + notificationsHtml();
  html = html + currentCoursesHtml(registered);
  html = html + waitlistsHtml();
  html = html + completedHtml();

  document.getElementById("profile").innerHTML = html;
}

// The "Current courses" card, with a Drop button on each row.
function currentCoursesHtml(registered) {
  var mine = getStudentSections(state, user.id);
  var html = '<h2 class="section-title">Current courses - ' + registered + ' hours</h2>';
  html = html + '<div class="card">';
  if (mine.length === 0) {
    html = html + '<p class="empty">No registrations yet. Browse the <a href="catalog.html">catalog</a>.</p>';
  }
  for (var i = 0; i < mine.length; i++) {
    var s = mine[i];
    var c = findById(state.courses, s.courseId);
    html = html + '<div class="list-row">';
    html = html + '  <div class="grow">';
    html = html + '    <div class="t">' + c.code + ' - ' + c.title + '</div>';
    html = html + '    <div class="s">' + formatDays(s.days) + ' - ' + formatTime(s.start) + ' to ' + formatTime(s.end) + ' - Room ' + s.room + ' - ' + c.credits + ' hours</div>';
    html = html + '  </div>';
    html = html + '  <button class="btn btn-danger btn-sm" onclick="onDrop(\'' + s.id + '\')">Drop</button>';
    html = html + '</div>';
  }
  html = html + '</div>';
  return html;
}

// The "Notifications" card (waitlist promotions). "" if there are none.
function notificationsHtml() {
  var list = getNotifications(state, user.id);
  if (list.length === 0) {
    return "";
  }
  var html = '<h2 class="section-title">Notifications</h2><div class="card">';
  for (var i = 0; i < list.length; i++) {
    html = html + '<div class="list-row"><div class="grow"><div class="t">' + list[i].text + '</div></div></div>';
  }
  return html + '</div>';
}

// The "Waitlists" card. Returns "" (nothing) if the student is on no waitlist.
function waitlistsHtml() {
  var html = "";
  var count = 0;
  for (var i = 0; i < state.waitlists.length; i++) {
    var w = state.waitlists[i];
    if (w.studentId !== user.id) {
      continue; // "continue" skips to the next item of the loop
    }
    var s = findById(state.sections, w.sectionId);
    if (s === null) {
      continue;
    }
    var c = findById(state.courses, s.courseId);
    var position = waitlistPosition(state, w.sectionId, user.id);
    count = count + 1;
    html = html + '<div class="list-row">';
    html = html + '  <div class="grow">';
    html = html + '    <div class="t">' + c.code + ' - ' + c.title + '</div>';
    html = html + '    <div class="s">' + formatDays(s.days) + ' - ' + formatTime(s.start) + ' to ' + formatTime(s.end) + '</div>';
    html = html + '  </div>';
    html = html + '  <span class="badge badge-warn">#' + position + ' in queue</span>';
    html = html + '</div>';
  }
  if (count === 0) {
    return "";
  }
  return '<h2 class="section-title">Waitlists</h2><div class="card">' + html + '</div>';
}

// The "Completed courses" table.
function completedHtml() {
  var rows = "";
  for (var i = 0; i < state.completed.length; i++) {
    var row = state.completed[i];
    if (row.studentId === user.id) {
      var c = findById(state.courses, row.courseId);
      var title = "-";
      var credits = "-";
      if (c !== null) {
        title = c.title;
        credits = c.credits;
      }
      rows = rows + '<tr><td>' + row.courseId + '</td><td>' + title + '</td><td>' + credits + '</td><td>' + row.grade + '</td></tr>';
    }
  }
  var html = '<h2 class="section-title">Completed courses</h2>';
  html = html + '<div class="card"><table class="table">';
  html = html + '<thead><tr><th>Course</th><th>Title</th><th>Hours</th><th>Grade</th></tr></thead>';
  html = html + '<tbody>' + rows + '</tbody></table></div>';
  return html;
}

// Drop button on a current course.
function onDrop(sectionId) {
  // Activity diagram "Drop a course": Confirm drop?
  if (confirm("Drop this course?") === false) {
    return;
  }
  var result = dropCourse(state, user.id, sectionId);
  saveState(state);

  var message = result.reason;
  if (result.ok) {
    message = message + describePromotion(state, result.promotion);
  }
  var kind = "err";
  if (result.ok) {
    kind = "ok";
  }
  showToast(message, kind);
  showProfile();
}

showProfile();
