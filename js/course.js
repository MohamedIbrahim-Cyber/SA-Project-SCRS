// course.js - the Course details page. It shows one course and its
// sections, and holds the Register / Drop / Join Waitlist buttons.

var state = loadState();
var user = requireLogin(state);
showNav(user, "catalog.html");
showFooter();

// The address looks like  course.html?course=CS305
// This reads the part after "course=".
var courseId = new URLSearchParams(location.search).get("course");
var course = findById(state.courses, courseId);


// Draws the whole page (the top part and every section card).
function showPage() {
  if (course === null) {
    document.getElementById("head").innerHTML =
      '<div class="empty">Course not found. <a href="catalog.html">Back to catalog</a></div>';
    document.getElementById("sections").innerHTML = "";
    return;
  }

  var courseSections = getCourseSections(state, course.id);

  // ----- top part: title and facts -----
  var top = "";
  top = top + '<div class="detail-head">';
  top = top + '  <div>';
  top = top + '    <span class="code">' + course.code + ' - ' + course.dept + ' ' + course.level + ' - ' + course.credits + ' credit hours</span>';
  top = top + '    <h1>' + course.title + '</h1>';
  top = top + '  </div>';
  top = top + '  <a class="btn btn-ghost btn-sm" href="catalog.html">Back to catalog</a>';
  top = top + '</div>';
  top = top + '<p class="page-sub">' + course.description + '</p>';
  top = top + '<div class="meta-grid">';
  top = top + '  <div class="cell"><span class="k">Term</span><span class="v">' + state.term + '</span></div>';
  top = top + '  <div class="cell"><span class="k">Instructor</span><span class="v">' + course.instructor + '</span></div>';
  top = top + '  <div class="cell"><span class="k">Prerequisites</span><span class="v">' + course.prerequisites + '</span></div>';
  top = top + '  <div class="cell"><span class="k">Sections</span><span class="v">' + courseSections.length + '</span></div>';
  top = top + '</div>';
  document.getElementById("head").innerHTML = top;

  // ----- one card per section -----
  var html = "";
  for (var i = 0; i < courseSections.length; i++) {
    var s = courseSections[i];
    var taken = countEnrolled(state, s.id);
    var left = seatsLeft(state, s.id);
    var enrolled = isEnrolled(state, user.id, s.id);
    var position = waitlistPosition(state, s.id, user.id);
    var queueLength = getWaitlist(state, s.id).length;

    // Decide which button(s) to show. Only ONE of these cases applies.
    var action = "";
    if (user.role === "admin") {
      action = '<span class="badge">' + taken + '/' + s.capacity + ' enrolled</span>';
    } else if (enrolled) {
      action = '<button class="btn btn-danger btn-sm" onclick="onDrop(\'' + s.id + '\')">Drop</button>';
    } else if (position !== null) {
      action = '<span class="badge badge-warn">Waitlist #' + position + ' of ' + queueLength + '</span>';
      action = action + '<button class="btn btn-quiet btn-sm" onclick="onLeaveWaitlist(\'' + s.id + '\')">Leave waitlist</button>';
    } else if (left > 0) {
      action = '<button class="btn btn-sm" onclick="onRegister(\'' + s.id + '\')">Register</button>';
    } else {
      action = '<button class="btn btn-sm" onclick="onJoinWaitlist(\'' + s.id + '\')">Join Waitlist</button>';
    }

    var seatsBadge = "";
    if (left > 0) {
      seatsBadge = '<span class="badge badge-success">' + left + ' of ' + s.capacity + ' seats left</span>';
    } else {
      seatsBadge = '<span class="badge badge-accent">Full - ' + taken + '/' + s.capacity + '</span>';
    }

    var registeredBadge = "";
    if (enrolled) {
      registeredBadge = '<span class="badge badge-success">Registered</span>';
    }

    html = html + '<div class="card">';
    html = html + '  <div class="row between">';
    html = html + '    <div>';
    html = html + '      <h3>Section ' + sectionNumber(s.id) + '</h3>';
    html = html + '      <p class="muted">' + formatDays(s.days) + ' - ' + formatTime(s.start) + ' to ' + formatTime(s.end) + ' - Room ' + s.room + '</p>';
    html = html + '      <p class="muted">' + s.instructor + '</p>';
    html = html + '    </div>';
    html = html + '    <div class="row">' + seatsBadge + registeredBadge + action + '</div>';
    html = html + '  </div>';
    // An empty box where the result message of this section will appear.
    html = html + '  <div id="result-' + s.id + '" class="result-box"></div>';
    html = html + '</div>';
  }
  document.getElementById("sections").innerHTML = html;
}

// Writes the result message (green or red) inside a section's card.
function showResult(sectionId, result, extraText) {
  var box = document.getElementById("result-" + sectionId);
  var cssClass = "banner banner-error";
  if (result.ok) {
    cssClass = "banner banner-ok";
  }
  box.innerHTML = '<div class="' + cssClass + '">' + result.reason + extraText + '</div>';
}

// After any button: save the data, redraw the page, then show the message.
function finish(sectionId, result, extraText) {
  saveState(state);
  showPage();
  showResult(sectionId, result, extraText);
  var kind = "err";
  if (result.ok) {
    kind = "ok";
  }
  showToast(result.reason + extraText, kind);
}


// ---------- the four buttons ----------

function onRegister(sectionId) {
  var result = registerCourse(state, user.id, sectionId);
  finish(sectionId, result, "");
}

function onDrop(sectionId) {
  // Activity diagram "Drop a course": Confirm drop?
  if (confirm("Drop this course?") === false) {
    return;
  }
  var result = dropCourse(state, user.id, sectionId);
  var extra = "";
  if (result.ok) {
    extra = describePromotion(state, result.promotion);
  }
  finish(sectionId, result, extra);
}

function onJoinWaitlist(sectionId) {
  var result = joinWaitlist(state, user.id, sectionId);
  finish(sectionId, result, "");
}

function onLeaveWaitlist(sectionId) {
  var result = leaveWaitlist(state, user.id, sectionId);
  finish(sectionId, result, "");
}

showPage();
