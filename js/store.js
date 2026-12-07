// store.js - saves and loads the data, remembers who is logged in, and
// holds small "helper" functions that every page uses.
//
// This file needs data.js to be loaded first (the HTML pages do that).

// The names under which the browser remembers things.
var STATE_KEY = "scrs-state-v3";      // the whole database
var SESSION_KEY = "scrs-session-v3";  // the id of the logged in user


// ---------- the database ----------

// Makes an independent copy of a list or object, so changing the copy
// does not change the original. (It turns it into text and back.)
function copyOf(thing) {
  return JSON.parse(JSON.stringify(thing));
}

// Builds a fresh "database" object from the starting lists in data.js.
function makeStartingState() {
  var fresh = {};
  fresh.users = copyOf(users);
  fresh.courses = copyOf(courses);
  fresh.sections = copyOf(sections);
  fresh.enrollments = copyOf(enrollments);
  fresh.completed = copyOf(completed);
  fresh.waitlists = copyOf(waitlists);
  fresh.holds = copyOf(holds);
  fresh.notifications = [];
  fresh.term = TERM;
  return fresh;
}

// Gets the database. The first time ever, it creates it from data.js and
// stores it in localStorage (a small storage space inside the browser).
function loadState() {
  var saved = localStorage.getItem(STATE_KEY);
  if (saved === null) {
    var fresh = makeStartingState();
    repairState(fresh);
    saveState(fresh);
    return fresh;
  }
  return repairState(JSON.parse(saved));
}

// Fills in the fields the class diagram gives every record, for data that was
// saved before those fields existed (an older browser copy of the database).
// It also puts the stored seat counts and queue positions back in order.
function repairState(state) {
  var i;
  if (!state.notifications) {
    state.notifications = [];
  }
  for (i = 0; i < state.enrollments.length; i++) {
    if (!state.enrollments[i].id) {
      state.enrollments[i].id = "e-" + (i + 1);
    }
    if (!state.enrollments[i].status) {
      state.enrollments[i].status = "confirmed";
    }
  }
  for (i = 0; i < state.holds.length; i++) {
    if (!state.holds[i].id) {
      state.holds[i].id = "h-" + (i + 1);
    }
    if (state.holds[i].isActive === undefined) {
      state.holds[i].isActive = true;
    }
  }
  for (i = 0; i < state.waitlists.length; i++) {
    if (!state.waitlists[i].id) {
      state.waitlists[i].id = "w-" + (i + 1);
    }
  }
  for (i = 0; i < state.courses.length; i++) {
    if (!state.courses[i].semester) {
      state.courses[i].semester = state.term;
    }
  }
  syncAllSections(state);
  return state;
}

// Brings one section's stored numbers back in line with the lists:
// enrolledCount is how many confirmed enrollments it has, and the waitlist
// entries are numbered 1, 2, 3 ... in queue order.
// Call this after anything that changes enrollments or the queue.
function syncSection(state, sectionId) {
  var section = findById(state.sections, sectionId);
  if (section === null) {
    return;
  }
  var count = 0;
  var i;
  for (i = 0; i < state.enrollments.length; i++) {
    if (state.enrollments[i].sectionId === sectionId && state.enrollments[i].status === "confirmed") {
      count = count + 1;
    }
  }
  section.enrolledCount = count;

  var place = 0;
  for (i = 0; i < state.waitlists.length; i++) {
    if (state.waitlists[i].sectionId === sectionId) {
      place = place + 1;
      state.waitlists[i].position = place;
    }
  }
}

// The same for every section (used when the database is loaded).
function syncAllSections(state) {
  for (var i = 0; i < state.sections.length; i++) {
    syncSection(state, state.sections[i].id);
  }
}

// Writes the database back to localStorage. Call this after every change.
function saveState(state) {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

// Throws away all changes and starts again from data.js.
function resetDemo() {
  localStorage.removeItem(STATE_KEY);
  return loadState();
}


// Saves a short message for a student. The Profile page shows these.
// (Used when a student is moved from the waitlist into a course.)
function addNotification(state, studentId, text) {
  state.notifications.push({ studentId: studentId, text: text, at: new Date().toISOString() });
}

// The notifications of one student, newest last.
function getNotifications(state, studentId) {
  var result = [];
  for (var i = 0; i < state.notifications.length; i++) {
    if (state.notifications[i].studentId === studentId) {
      result.push(state.notifications[i]);
    }
  }
  return result;
}


// ---------- login ----------

// Remembers that this user is logged in (until the tab is closed).
function signIn(user) {
  sessionStorage.setItem(SESSION_KEY, user.id);
}

function signOut() {
  sessionStorage.removeItem(SESSION_KEY);
}

// Returns the logged in user, or null if nobody is logged in.
function getCurrentUser(state) {
  var userId = sessionStorage.getItem(SESSION_KEY);
  if (userId === null) {
    return null;
  }
  return findById(state.users, userId);
}

// Every page except the login page calls this first. If nobody is logged
// in, it sends the visitor back to the login page.
function requireLogin(state) {
  var user = getCurrentUser(state);
  if (user === null) {
    location.href = "index.html";
  }
  return user;
}


// ---------- small helpers ----------

// Looks through a list for the item whose id matches. Returns null when
// there is no such item.
function findById(list, id) {
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) {
      return list[i];
    }
  }
  return null;
}

// How many students are registered in a section. The number is stored on the
// section itself (Section.enrolledCount in the class diagram); syncSection
// keeps it correct after every registration, drop or promotion.
function countEnrolled(state, sectionId) {
  var section = findById(state.sections, sectionId);
  if (section === null) {
    return 0;
  }
  if (typeof section.enrolledCount !== "number") {
    syncSection(state, sectionId);
  }
  return section.enrolledCount;
}

// How many free seats a section has left.
function seatsLeft(state, sectionId) {
  var section = findById(state.sections, sectionId);
  return section.capacity - countEnrolled(state, sectionId);
}

// The waitlist entries of one section, in queue order.
function getWaitlist(state, sectionId) {
  var queue = [];
  for (var i = 0; i < state.waitlists.length; i++) {
    if (state.waitlists[i].sectionId === sectionId) {
      queue.push(state.waitlists[i]);
    }
  }
  return queue;
}

// A student's place in a section's waitlist (1 = first). null if not queued.
// The place is stored on the entry (Waitlist.position in the class diagram)
// and syncSection renumbers the queue whenever it changes.
function waitlistPosition(state, sectionId, studentId) {
  var queue = getWaitlist(state, sectionId);
  for (var i = 0; i < queue.length; i++) {
    if (queue[i].studentId === studentId) {
      if (typeof queue[i].position === "number" && queue[i].position > 0) {
        return queue[i].position;
      }
      return i + 1;
    }
  }
  return null;
}

// Is this student registered in this section?
// Only a confirmed enrollment counts: a drop cancels the row (status
// "cancelled") instead of throwing it away, so every question here asks for
// the confirmed ones.
function isEnrolled(state, studentId, sectionId) {
  for (var i = 0; i < state.enrollments.length; i++) {
    var e = state.enrollments[i];
    if (e.studentId === studentId && e.sectionId === sectionId && e.status === "confirmed") {
      return true;
    }
  }
  return false;
}

// The list of sections a student is registered in.
function getStudentSections(state, studentId) {
  var result = [];
  for (var i = 0; i < state.enrollments.length; i++) {
    var e = state.enrollments[i];
    if (e.studentId === studentId && e.status === "confirmed") {
      var section = findById(state.sections, e.sectionId);
      if (section !== null) {
        result.push(section);
      }
    }
  }
  return result;
}

// The sections that belong to one course.
function getCourseSections(state, courseId) {
  var result = [];
  for (var i = 0; i < state.sections.length; i++) {
    if (state.sections[i].courseId === courseId) {
      result.push(state.sections[i]);
    }
  }
  return result;
}

// Only the students (not the admin).
function getStudents(state) {
  var result = [];
  for (var i = 0; i < state.users.length; i++) {
    if (state.users[i].role === "student") {
      result.push(state.users[i]);
    }
  }
  return result;
}

// Finds the active hold on a student's record, or null if there is none.
// Removing a hold sets isActive to false (Hold.isActive in the class diagram)
// and leaves the row in place, so the record still shows it was placed.
function findHold(state, studentId) {
  for (var i = 0; i < state.holds.length; i++) {
    if (state.holds[i].studentId === studentId && state.holds[i].isActive !== false) {
      return state.holds[i];
    }
  }
  return null;
}

// Turns minutes after midnight into text. 810 becomes "1:30 PM".
function formatTime(minutes) {
  var hours = Math.floor(minutes / 60);
  var mins = minutes % 60;
  var ampm = "AM";
  if (hours >= 12) {
    ampm = "PM";
  }
  var shownHour = hours % 12;
  if (shownHour === 0) {
    shownHour = 12;
  }
  var shownMins = "" + mins;
  if (mins < 10) {
    shownMins = "0" + mins;
  }
  return shownHour + ":" + shownMins + " " + ampm;
}

// ["Sun", "Tue"] becomes "Sun / Tue".
function formatDays(days) {
  return days.join(" / ");
}

// "Mohamed Ibrahim" becomes "MI" (used in the round avatar).
function getInitials(name) {
  var words = name.split(" ");
  var letters = words[0].charAt(0);
  if (words.length > 1) {
    letters = letters + words[1].charAt(0);
  }
  return letters.toUpperCase();
}

// The seat number in a section id: "S-CS305-2" becomes "2".
function sectionNumber(sectionId) {
  var parts = sectionId.split("-");
  return parts[parts.length - 1];
}
