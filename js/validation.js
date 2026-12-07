// validation.js - the rules of the system.
//
// When a student presses Register we run five checks, always in the same
// order (the order of the use case diagram):
//     1. hold  2. already completed  3. time conflict  4. credit limit  5. capacity
// The first check that fails stops everything and its reason is shown.
//
// Every check returns an object:
//     { ok: true }                                  - the check passed
//     { ok: false, code: "HOLD", reason: "..." }    - the check failed, and why
// Nothing here touches the page. These functions only look at the data and
// change the data. (The page files show the results.)
//
// Needs data.js and store.js to be loaded first.


// ---------- the five checks ----------

// CHECK 1: does the student have a hold on their record?
function checkHold(state, studentId) {
  var hold = findHold(state, studentId);
  if (hold !== null) {
    return {
      ok: false,
      code: "HOLD",
      reason: "Registration is blocked by a hold on your record: " + hold.reason
    };
  }
  return { ok: true };
}

// CHECK 2: has the student already passed this course?
function checkCompleted(state, studentId, courseId) {
  for (var i = 0; i < state.completed.length; i++) {
    var row = state.completed[i];
    if (row.studentId === studentId && row.courseId === courseId) {
      var course = findById(state.courses, courseId);
      return {
        ok: false,
        code: "COMPLETED",
        reason: "You already completed " + course.code + " - " + course.title + " with grade " + row.grade + "."
      };
    }
  }
  return { ok: true };
}

// Helper for check 3: do two sections overlap in time?
// They overlap if they share a day AND one starts before the other ends.
function sectionsOverlap(a, b) {
  var shareDay = false;
  for (var i = 0; i < a.days.length; i++) {
    if (b.days.indexOf(a.days[i]) !== -1) {
      shareDay = true;
    }
  }
  if (shareDay === false) {
    return false;
  }
  return a.start < b.end && b.start < a.end;
}

// CHECK 3: does the new section clash with a section the student already has?
function checkTimeConflict(state, studentId, sectionId) {
  var target = findById(state.sections, sectionId);
  var mine = getStudentSections(state, studentId);
  for (var i = 0; i < mine.length; i++) {
    if (sectionsOverlap(mine[i], target)) {
      var course = findById(state.courses, mine[i].courseId);
      return {
        ok: false,
        code: "CONFLICT",
        reason: "Time conflict with " + course.code + " (" + mine[i].days.join("/") + " " +
          formatTime(mine[i].start) + " to " + formatTime(mine[i].end) + ")."
      };
    }
  }
  return { ok: true };
}

// Helper for check 4: the credit hours the student is registered in now.
function registeredHours(state, studentId) {
  var mine = getStudentSections(state, studentId);
  var total = 0;
  for (var i = 0; i < mine.length; i++) {
    var course = findById(state.courses, mine[i].courseId);
    total = total + course.credits;
  }
  return total;
}

// CHECK 4: would the new course push the student over their credit limit?
function checkCreditLimit(state, studentId, courseId) {
  var student = findById(state.users, studentId);
  var course = findById(state.courses, courseId);
  var current = registeredHours(state, studentId);
  var afterwards = current + course.credits;
  if (afterwards > student.creditLimit) {
    return {
      ok: false,
      code: "LIMIT",
      reason: course.code + " is " + course.credits + " credit hours. You have " + current +
        " of your " + student.creditLimit + "-hour limit, so this would take you to " + afterwards + "."
    };
  }
  return { ok: true };
}

// CHECK 5: is there a free seat?
function checkCapacity(state, sectionId) {
  var section = findById(state.sections, sectionId);
  var taken = countEnrolled(state, sectionId);
  if (taken >= section.capacity) {
    return {
      ok: false,
      code: "FULL",
      reason: "This section is full (" + taken + "/" + section.capacity + "). You can join its waitlist."
    };
  }
  return { ok: true };
}


// ---------- running the checks in order ----------

// Runs checks 1 to 4 (everything except capacity).
// Returns { ok: true } or the first failure.
// Used when joining a waitlist: the section is full on purpose, so only
// the other four checks matter.
function runEligibilityChecks(state, studentId, section) {
  var result = checkHold(state, studentId);
  if (result.ok === false) { return result; }

  result = checkCompleted(state, studentId, section.courseId);
  if (result.ok === false) { return result; }

  result = checkTimeConflict(state, studentId, section.id);
  if (result.ok === false) { return result; }

  result = checkCreditLimit(state, studentId, section.courseId);
  if (result.ok === false) { return result; }

  return { ok: true };
}

// Runs all five checks: the four above, then capacity.
function runAllChecks(state, studentId, section) {
  var result = runEligibilityChecks(state, studentId, section);
  if (result.ok === false) { return result; }
  return checkCapacity(state, section.id);
}


// ---------- changing the lists ----------
// Two different things happen here: an enrollment is cancelled (the row stays
// in the list, marked "cancelled") and a waitlist entry is removed (the row
// goes away, because the queue has no history to keep).

// Cancelling an enrollment (Enrollment.cancel in the class diagram): the row
// stays in the list with status "cancelled", so it keeps the date it was made
// and the record still shows the course was taken once. Every question about
// who is registered asks for the confirmed rows only.
function removeEnrollment(state, studentId, sectionId) {
  for (var i = 0; i < state.enrollments.length; i++) {
    var e = state.enrollments[i];
    if (e.studentId === studentId && e.sectionId === sectionId && e.status === "confirmed") {
      e.status = "cancelled";
    }
  }
}

function removeFromWaitlist(state, studentId, sectionId) {
  var kept = [];
  for (var i = 0; i < state.waitlists.length; i++) {
    var w = state.waitlists[i];
    if (!(w.studentId === studentId && w.sectionId === sectionId)) {
      kept.push(w);
    }
  }
  state.waitlists = kept;
}


// ---------- student actions ----------

// REGISTER: run the five checks. There are three endings, the same three the
// sequence diagram draws:
//   all five pass       -> the enrollment is created
//   only capacity fails -> the student joins the waitlist (not a refusal)
//   anything else fails -> the reason comes back and nothing changes
function registerCourse(state, studentId, sectionId) {
  var section = findById(state.sections, sectionId);
  if (section === null) {
    return { ok: false, code: "MISSING", reason: "Section not found." };
  }
  if (isEnrolled(state, studentId, sectionId)) {
    return { ok: false, code: "DUPLICATE", reason: "You are already registered in this section." };
  }

  var result = runAllChecks(state, studentId, section);
  if (result.ok === false && result.code !== "FULL") {
    return result;
  }

  var course = findById(state.courses, section.courseId);

  // The only failed check is capacity: the student is eligible, the section is
  // full, so they go into the queue and get a confirmation, not an error.
  if (result.ok === false) {
    var place = waitlistPosition(state, sectionId, studentId);
    if (place === null) {
      state.waitlists.push({
        id: "w-" + Date.now(),
        sectionId: sectionId,
        studentId: studentId,
        at: new Date().toISOString(),
        position: 0
      });
      syncSection(state, sectionId);
      place = waitlistPosition(state, sectionId, studentId);
    }
    return {
      ok: true,
      code: "WAITLISTED",
      reason: course.code + " is full, so you are #" + place + " on its waitlist.",
      position: place
    };
  }

  state.enrollments.push({
    id: "e-" + Date.now(),
    studentId: studentId,
    sectionId: sectionId,
    at: new Date().toISOString(),
    status: "confirmed"
  });
  // If the student was waiting for this section, they leave the waitlist.
  removeFromWaitlist(state, studentId, sectionId);
  syncSection(state, sectionId);

  return { ok: true, code: "REGISTERED", reason: "Registered in " + course.code + " - " + course.title + "." };
}

// DROP: remove the enrollment, then offer the free seat to the waitlist.
// The sequence diagram draws three cases: not on the course at all (refused),
// registered (the enrollment is cancelled and the seat is freed), and on the
// waitlist only (the waitlist entry is removed).
function dropCourse(state, studentId, sectionId) {
  var section = findById(state.sections, sectionId);
  if (section === null) {
    return { ok: false, code: "MISSING", reason: "Section not found." };
  }
  var course = findById(state.courses, section.courseId);

  if (isEnrolled(state, studentId, sectionId) === false) {
    if (waitlistPosition(state, sectionId, studentId) !== null) {
      removeFromWaitlist(state, studentId, sectionId);
      syncSection(state, sectionId);
      return {
        ok: true,
        code: "LEFT_WAITLIST",
        reason: "You were not registered, so you were removed from the waitlist for " + course.code + ".",
        promotion: { promoted: [], skipped: [] }
      };
    }
    return { ok: false, code: "NOT_ENROLLED", reason: "You are not registered in this section." };
  }

  removeEnrollment(state, studentId, sectionId);
  var promotion = promoteFromWaitlist(state, sectionId);
  syncSection(state, sectionId);
  return { ok: true, code: "DROPPED", reason: "Dropped " + course.code + ". The seat is free.", promotion: promotion };
}

// JOIN WAITLIST: allowed only if the student passes checks 1 to 4.
function joinWaitlist(state, studentId, sectionId) {
  var section = findById(state.sections, sectionId);
  if (section === null) {
    return { ok: false, code: "MISSING", reason: "Section not found." };
  }
  if (isEnrolled(state, studentId, sectionId)) {
    return { ok: false, code: "DUPLICATE", reason: "You are already registered in this section." };
  }
  if (waitlistPosition(state, sectionId, studentId) !== null) {
    return { ok: false, code: "QUEUED", reason: "You are already on this waitlist." };
  }

  var result = runEligibilityChecks(state, studentId, section);
  if (result.ok === false) {
    return result;
  }

  state.waitlists.push({ id: "w-" + Date.now(), sectionId: sectionId, studentId: studentId, at: new Date().toISOString(), position: 0 });
  syncSection(state, sectionId);
  var position = waitlistPosition(state, sectionId, studentId);
  return { ok: true, code: "WAITLISTED", reason: "You are #" + position + " on the waitlist.", position: position };
}

// Check that a course form is filled in correctly (activity diagram
// "Add / update course: Data valid?"). Returns "" when fine, or the error text.
function checkCourseData(code, title, credits, instructor) {
  if (code === "" || title === "" || instructor === "") {
    return "Fill in the code, title and instructor.";
  }
  if (isNaN(credits) || credits < 1 || credits > 6) {
    return "Credit hours must be a number from 1 to 6.";
  }
  return "";
}

// LEAVE WAITLIST
function leaveWaitlist(state, studentId, sectionId) {
  removeFromWaitlist(state, studentId, sectionId);
  return { ok: true, code: "LEFT", reason: "Removed from the waitlist." };
}

// WAITLIST PROMOTION: called when a seat becomes free (a student dropped,
// or the admin raised the capacity).
// We do NOT just seat the first person blindly. Since they queued, they
// may have got a hold, or a clashing course, or hit the credit limit. So we
// run checks 1 to 4 again for the person at the front:
//     - passes  -> they get the seat
//     - fails   -> they are skipped (removed from the queue, reason saved)
// and we move on to the next person, until the seats are full or the queue is empty.
// Returns two lists: who was promoted and who was skipped.
function promoteFromWaitlist(state, sectionId) {
  var section = findById(state.sections, sectionId);
  var promoted = [];
  var skipped = [];
  if (section === null) {
    return { promoted: promoted, skipped: skipped };
  }
  // Bring the stored seat count up to date first: the caller has just removed
  // an enrollment (or raised the capacity), and the loop below reads that number.
  syncSection(state, sectionId);

  // Keep going while there is a free seat.
  while (countEnrolled(state, sectionId) < section.capacity) {
    var queue = getWaitlist(state, sectionId);
    if (queue.length === 0) {
      break; // nobody is waiting, stop the loop
    }
    var next = queue[0];
    var result = runEligibilityChecks(state, next.studentId, section);

    // Either way, the person at the front leaves the queue.
    removeFromWaitlist(state, next.studentId, sectionId);

    if (result.ok) {
      state.enrollments.push({
        id: "e-" + Date.now() + "-" + next.studentId,
        studentId: next.studentId,
        sectionId: sectionId,
        at: new Date().toISOString(),
        status: "confirmed"
      });
      promoted.push({ studentId: next.studentId });
      // Activity diagram "Drop a course": register the student and notify them.
      var promotedCourse = findById(state.courses, section.courseId);
      addNotification(state, next.studentId, "A seat opened in " + promotedCourse.code + " - " + promotedCourse.title + ". You were moved from the waitlist and registered.");
    } else {
      skipped.push({ studentId: next.studentId, reason: result.reason, code: result.code });
    }
    // The seat count and the queue numbers change on every pass of the loop.
    syncSection(state, sectionId);
  }
  return { promoted: promoted, skipped: skipped };
}


// ---------- admin actions ----------

// FORCE ENROLL (override): the admin adds a student and skips every check
// on purpose, including capacity. The sequence diagram still validates the
// student and the section first, so a wrong record comes back as a warning.
function forceEnroll(state, studentId, sectionId) {
  var student = findById(state.users, studentId);
  var section = findById(state.sections, sectionId);
  if (student === null || section === null) {
    return { ok: false, code: "INVALID", reason: "That student or section is not in the system." };
  }
  if (isEnrolled(state, studentId, sectionId)) {
    return { ok: false, code: "DUPLICATE", reason: "Already enrolled in this section." };
  }
  state.enrollments.push({
    id: "e-" + Date.now(),
    studentId: studentId,
    sectionId: sectionId,
    at: new Date().toISOString(),
    status: "confirmed"
  });
  removeFromWaitlist(state, studentId, sectionId);
  syncSection(state, sectionId);

  var course = findById(state.courses, section.courseId);
  return { ok: true, code: "FORCED", reason: "Force-enrolled in " + course.code + " (all checks skipped)." };
}

// DELETE COURSE: first remove the course from every schedule and waitlist,
// then remove its sections, then the course itself.
function deleteCourse(state, courseId) {
  var courseSections = getCourseSections(state, courseId);

  var removedEnrollments = 0;
  var removedWaitlists = 0;
  var keptEnrollments = [];
  var keptWaitlists = [];
  var keptSections = [];
  var keptCourses = [];
  var i;

  for (i = 0; i < state.enrollments.length; i++) {
    if (sectionIsInList(courseSections, state.enrollments[i].sectionId)) {
      if (state.enrollments[i].status === "confirmed") {
        removedEnrollments = removedEnrollments + 1;
      }
    } else {
      keptEnrollments.push(state.enrollments[i]);
    }
  }
  for (i = 0; i < state.waitlists.length; i++) {
    if (sectionIsInList(courseSections, state.waitlists[i].sectionId)) {
      removedWaitlists = removedWaitlists + 1;
    } else {
      keptWaitlists.push(state.waitlists[i]);
    }
  }
  for (i = 0; i < state.sections.length; i++) {
    if (state.sections[i].courseId !== courseId) {
      keptSections.push(state.sections[i]);
    }
  }
  for (i = 0; i < state.courses.length; i++) {
    if (state.courses[i].id !== courseId) {
      keptCourses.push(state.courses[i]);
    }
  }

  state.enrollments = keptEnrollments;
  state.waitlists = keptWaitlists;
  state.sections = keptSections;
  state.courses = keptCourses;

  return {
    ok: true,
    code: "DELETED",
    reason: "Course deleted. Removed from " + removedEnrollments + " schedule(s) and " + removedWaitlists + " waitlist entry(ies)."
  };
}

// Helper for deleteCourse: is this section id in a list of sections?
function sectionIsInList(sectionList, sectionId) {
  for (var i = 0; i < sectionList.length; i++) {
    if (sectionList[i].id === sectionId) {
      return true;
    }
  }
  return false;
}

// CHANGE CAPACITY: set a new number of seats. More seats can mean waiting
// students get in, so run the promotion.
function adjustCapacity(state, sectionId, newCapacity) {
  var section = findById(state.sections, sectionId);
  var number = Number(newCapacity);
  if (isNaN(number) || number < 0) {
    number = 0;
  }
  section.capacity = number;
  var promotion = promoteFromWaitlist(state, sectionId);
  syncSection(state, sectionId);
  return { ok: true, code: "CAPACITY", reason: "Capacity set to " + number + ".", promotion: promotion };
}


// ---------- student records ----------

// GPA = (sum of grade points x credit hours) / (sum of credit hours).
// GRADE_POINTS (in data.js) says how many points each letter is worth.
function calculateGpa(state, studentId) {
  var points = 0;
  var hours = 0;
  for (var i = 0; i < state.completed.length; i++) {
    var row = state.completed[i];
    if (row.studentId === studentId) {
      var course = findById(state.courses, row.courseId);
      var credits = 3; // if the course was deleted, assume 3 hours
      if (course !== null) {
        credits = course.credits;
      }
      points = points + GRADE_POINTS[row.grade] * credits;
      hours = hours + credits;
    }
  }
  if (hours === 0) {
    return 0;
  }
  return Math.round((points / hours) * 100) / 100; // keep 2 decimals
}

// Total credit hours of the courses the student already passed.
function finishedHours(state, studentId) {
  var total = 0;
  for (var i = 0; i < state.completed.length; i++) {
    var row = state.completed[i];
    if (row.studentId === studentId) {
      var course = findById(state.courses, row.courseId);
      if (course !== null) {
        total = total + course.credits;
      } else {
        total = total + 3;
      }
    }
  }
  return total;
}

// Turns the result of promoteFromWaitlist into a sentence for the screen.
function describePromotion(state, promotion) {
  var text = "";
  var i;
  for (i = 0; i < promotion.promoted.length; i++) {
    var student = findById(state.users, promotion.promoted[i].studentId);
    text = text + " " + student.name + " was promoted from the waitlist into the freed seat.";
  }
  for (i = 0; i < promotion.skipped.length; i++) {
    var skippedStudent = findById(state.users, promotion.skipped[i].studentId);
    text = text + " " + skippedStudent.name + " was skipped on the waitlist: " + promotion.skipped[i].reason;
  }
  return text;
}
