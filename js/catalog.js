// catalog.js - the Catalog page: browse, search and filter courses.

var state = loadState();
var user = requireLogin(state);
showNav(user, "catalog.html");
showFooter();

// The filters the student has chosen. An empty text "" means "no filter".
var searchText = "";
var chosenDept = "";
var chosenLevel = "";
var chosenDay = "";

var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu"];


// Does this course pass all the filters? Returns true or false.
function courseMatches(course) {
  // 1. Search box: the text must appear in the code, title or instructor.
  var words = searchText.trim().toLowerCase();
  if (words !== "") {
    var haystack = (course.code + " " + course.title + " " + course.instructor).toLowerCase();
    if (haystack.indexOf(words) === -1) {
      return false;
    }
  }
  // 2. Department button.
  if (chosenDept !== "" && course.dept !== chosenDept) {
    return false;
  }
  // 3. Level button.
  if (chosenLevel !== "" && String(course.level) !== chosenLevel) {
    return false;
  }
  // 4. Day button: at least one section must meet on that day.
  if (chosenDay !== "") {
    var sectionsOfCourse = getCourseSections(state, course.id);
    var meetsThatDay = false;
    for (var i = 0; i < sectionsOfCourse.length; i++) {
      if (sectionsOfCourse[i].days.indexOf(chosenDay) !== -1) {
        meetsThatDay = true;
      }
    }
    if (meetsThatDay === false) {
      return false;
    }
  }
  return true;
}

// Adds up the free seats of all the sections of a course.
function totalSeatsLeft(course) {
  var sectionsOfCourse = getCourseSections(state, course.id);
  var total = 0;
  for (var i = 0; i < sectionsOfCourse.length; i++) {
    var left = seatsLeft(state, sectionsOfCourse[i].id);
    if (left > 0) {
      total = total + left;
    }
  }
  return total;
}

// Draws the cards. Runs at the start and again after every search or filter click.
function showCourses() {
  // Step 1: every course is listed (a new course shows up right after the admin adds it).
  var offered = [];
  var i;
  for (i = 0; i < state.courses.length; i++) {
    offered.push(state.courses[i]);
  }

  // Step 2: keep the ones that pass the filters.
  var shown = [];
  for (i = 0; i < offered.length; i++) {
    if (courseMatches(offered[i])) {
      shown.push(offered[i]);
    }
  }

  document.getElementById("count").textContent =
    shown.length + " of " + offered.length + " courses - " + state.term;

  if (shown.length === 0) {
    document.getElementById("grid").innerHTML =
      '<div class="empty">No courses match. Try clearing a filter.</div>';
    return;
  }

  // Step 3: build the HTML of one card per course and put it on the page.
  var html = "";
  for (i = 0; i < shown.length; i++) {
    var course = shown[i];
    var courseSections = getCourseSections(state, course.id);
    var first = courseSections[0]; // undefined if the course has no sections
    var left = totalSeatsLeft(course);

    var seatsText = "Full";
    var seatsClass = "badge badge-accent";
    if (courseSections.length === 0) {
      seatsText = "No sections";
      seatsClass = "badge";
    } else if (left > 0) {
      seatsText = left + " seats left";
      seatsClass = "badge badge-success";
    }

    html = html + '<a class="card course-card" href="course.html?course=' + course.id + '">';
    html = html + '  <span class="code">' + course.code + ' - ' + course.dept + ' ' + course.level + '</span>';
    html = html + '  <h3>' + course.title + '</h3>';
    html = html + '  <div class="meta">';
    html = html + '    <span>' + course.instructor + '</span>';
    html = html + '    <span>' + course.credits + ' credit hours - ' + courseSections.length + ' section(s)</span>';
    if (first === undefined) {
      html = html + '    <span>No sections yet</span>';
    } else {
      html = html + '    <span>' + formatDays(first.days) + ' - ' + formatTime(first.start) + ' to ' + formatTime(first.end) + '</span>';
    }
    html = html + '  </div>';
    html = html + '  <div class="foot-row">';
    html = html + '    <span class="' + seatsClass + '">' + seatsText + '</span>';
    html = html + '    <span class="badge">Details</span>';
    html = html + '  </div>';
    html = html + '</a>';
  }
  document.getElementById("grid").innerHTML = html;
}


// ---------- the search box and the filter buttons ----------

// The search box calls this every time a letter is typed.
function onSearchTyped() {
  searchText = document.getElementById("q").value;
  showCourses();
}

// A filter button calls this. "kind" says which filter it belongs to
// ("dept", "level" or "day") and "value" is what the button stands for.
// Clicking the same button a second time switches the filter off.
function onFilterClicked(kind, value) {
  if (kind === "dept") {
    if (chosenDept === value) { chosenDept = ""; } else { chosenDept = value; }
  } else if (kind === "level") {
    if (chosenLevel === value) { chosenLevel = ""; } else { chosenLevel = value; }
  } else if (kind === "day") {
    if (chosenDay === value) { chosenDay = ""; } else { chosenDay = value; }
  }
  showFilterButtons();
  showCourses();
}

// Draws one row of filter buttons. "pairs" is a list of [value, label].
function makeButtons(kind, pairs, chosen) {
  var html = "";
  for (var i = 0; i < pairs.length; i++) {
    var value = pairs[i][0];
    var label = pairs[i][1];
    var cssClass = "chip";
    if (value === chosen) {
      cssClass = "chip on"; // the highlighted (selected) button
    }
    html = html + '<button class="' + cssClass + '" onclick="onFilterClicked(\'' + kind + "', '" + value + '\')">' + label + '</button>';
  }
  return html;
}

function showFilterButtons() {
  var deptPairs = [["CS", "CS"], ["MATH", "Math"], ["HUM", "Humanities"], ["SCI", "Science"]];
  var levelPairs = [["100", "100 level"], ["200", "200 level"], ["300", "300 level"], ["400", "400 level"]];
  var dayPairs = [];
  for (var i = 0; i < DAYS.length; i++) {
    dayPairs.push([DAYS[i], DAYS[i]]);
  }
  document.getElementById("dept-chips").innerHTML = makeButtons("dept", deptPairs, chosenDept);
  document.getElementById("level-chips").innerHTML = makeButtons("level", levelPairs, chosenLevel);
  document.getElementById("day-chips").innerHTML = makeButtons("day", dayPairs, chosenDay);
}

// Start: draw the buttons and the cards.
showFilterButtons();
showCourses();
