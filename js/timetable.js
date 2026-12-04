// timetable.js - the Weekly timetable page.
// It draws a table: one row per hour (8 AM to 8 PM), one column per day.
// A cell shows a course if that course has class during that hour.

var state = loadState();
var user = requireLogin(state);
showNav(user, "timetable.html");
showFooter();

var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var FIRST_HOUR = 8;   // the table starts at 8:00
var LAST_HOUR = 20;   // and ends at 20:00 (8 PM)

// Different background colors so different courses are easy to tell apart.
var COLORS = ["color-a", "color-b", "color-c", "color-d", "color-e"];


// Which color class does each course get? We give the colors out in order:
// the first course gets color-a, the second color-b, and so on.
function colorForCourse(courseId, mySections) {
  var seen = []; // the course ids we have met so far
  for (var i = 0; i < mySections.length; i++) {
    if (seen.indexOf(mySections[i].courseId) === -1) {
      seen.push(mySections[i].courseId);
    }
  }
  var position = seen.indexOf(courseId);
  return COLORS[position % COLORS.length]; // % wraps around if we run out of colors
}

// Finds the section (if any) that has class on this day during this hour.
// The hour [h:00, h+1:00) is in minutes: hour * 60 up to hour * 60 + 60.
function findClassAt(mySections, day, hour) {
  var slotStart = hour * 60;
  var slotEnd = slotStart + 60;
  for (var i = 0; i < mySections.length; i++) {
    var s = mySections[i];
    var meetsThatDay = s.days.indexOf(day) !== -1;
    var overlapsHour = s.start < slotEnd && s.end > slotStart;
    if (meetsThatDay && overlapsHour) {
      return s;
    }
  }
  return null;
}

function showTimetable() {
  var mySections = getStudentSections(state, user.id);

  // Activity diagram "Timetable": Any courses? No -> show an empty message.
  if (mySections.length === 0) {
    document.getElementById("tt").innerHTML =
      '<div class="empty">Your timetable is empty. Register for a course in the <a href="catalog.html">catalog</a>.</div>';
    showWaitlistNote();
    return;
  }

  // Header row: an empty corner cell, then the 7 day names.
  var html = "<table class='tt'><thead><tr><th></th>";
  var d;
  for (d = 0; d < DAYS.length; d++) {
    html = html + "<th>" + DAYS[d] + "</th>";
  }
  html = html + "</tr></thead><tbody>";

  // One row per hour.
  for (var hour = FIRST_HOUR; hour < LAST_HOUR; hour++) {
    html = html + "<tr><td class='time-cell'>" + formatTime(hour * 60) + "</td>";
    for (d = 0; d < DAYS.length; d++) {
      var s = findClassAt(mySections, DAYS[d], hour);
      if (s === null) {
        html = html + "<td></td>";
      } else {
        var c = findById(state.courses, s.courseId);
        html = html + "<td class='busy " + colorForCourse(s.courseId, mySections) + "'>";
        html = html + "<b>" + c.code + "</b> " + s.room + "</td>";
      }
    }
    html = html + "</tr>";
  }
  html = html + "</tbody></table>";
  document.getElementById("tt").innerHTML = html;

  showWaitlistNote();
}

// Under the table: sections the student is waiting for (not on the table yet).
function showWaitlistNote() {
  var html = "";
  for (var i = 0; i < state.waitlists.length; i++) {
    var w = state.waitlists[i];
    if (w.studentId !== user.id) {
      continue;
    }
    var s = findById(state.sections, w.sectionId);
    if (s === null) {
      continue;
    }
    var c = findById(state.courses, s.courseId);
    var position = waitlistPosition(state, w.sectionId, user.id);
    html = html + '<span class="badge badge-warn">' + c.code + ' (' + formatDays(s.days) + ' ' +
      formatTime(s.start) + ' to ' + formatTime(s.end) + ') - waitlist #' + position + ', not on the table yet</span> ';
  }
  document.getElementById("tt-note").innerHTML = html;
}

showTimetable();
