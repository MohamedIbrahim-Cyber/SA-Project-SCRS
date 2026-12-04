// validation.js — the heart of the system.
// Register For Course carries the five include/extend checks from the use
// case diagram. They are five pure functions, run in the diagram's order:
//   checkHold → checkCompleted → checkTimeConflict → checkCreditLimit → checkCapacity
// Each returns { ok: true } or { ok: false, code, reason }. registerCourse()
// stops at the first failure so the student sees exactly why.
// No DOM here — everything takes and returns plain state, so the checks are
// testable on their own and the admin's force-enroll can skip them by choice.

import { byId, enrolledCount } from "./store.js";
import { GRADE_POINTS } from "./data/enrollments.js";

export function checkHold(state, studentId) {
  const hold = state.holds.find((h) => h.studentId === studentId);
  if (hold) {
    return {
      ok: false,
      code: "HOLD",
      reason: `Registration is blocked by a hold on your record: ${hold.reason}`,
    };
  }
  return { ok: true };
}

export function checkCompleted(state, studentId, courseId) {
  const course = byId(state.courses, courseId);
  const done = state.completed.find(
    (c) => c.studentId === studentId && c.courseId === courseId
  );
  if (done) {
    return {
      ok: false,
      code: "COMPLETED",
      reason: `You already completed ${course.code} — ${course.title} with grade ${done.grade}.`,
    };
  }
  return { ok: true };
}

function overlaps(a, b) {
  return a.days.some((d) => b.days.includes(d)) && a.start < b.end && b.start < a.end;
}

export function checkTimeConflict(state, studentId, sectionId) {
  const target = byId(state.sections, sectionId);
  const mine = state.enrollments
    .filter((e) => e.studentId === studentId)
    .map((e) => byId(state.sections, e.sectionId))
    .filter(Boolean);
  const hit = mine.find((s) => overlaps(s, target));
  if (hit) {
    const course = byId(state.courses, hit.courseId);
    return {
      ok: false,
      code: "CONFLICT",
      reason: `Time conflict with ${course.code} (${hit.days.join("/")} ${fmt(hit.start)}–${fmt(hit.end)}).`,
    };
  }
  return { ok: true };
}

export function registeredHours(state, studentId) {
  return state.enrollments
    .filter((e) => e.studentId === studentId)
    .map((e) => byId(state.sections, e.sectionId))
    .filter(Boolean)
    .reduce((sum, s) => sum + byId(state.courses, s.courseId).credits, 0);
}

export function checkCreditLimit(state, studentId, courseId) {
  const student = byId(state.users, studentId);
  const course = byId(state.courses, courseId);
  const current = registeredHours(state, studentId);
  if (current + course.credits > student.creditLimit) {
    return {
      ok: false,
      code: "LIMIT",
      reason: `${course.code} is ${course.credits} credit hours; you have ${current} of your ${student.creditLimit}-hour limit, so this would take you to ${current + course.credits}.`,
    };
  }
  return { ok: true };
}

export function checkCapacity(state, sectionId) {
  const section = byId(state.sections, sectionId);
  const taken = enrolledCount(state, sectionId);
  if (taken >= section.capacity) {
    return {
      ok: false,
      code: "FULL",
      reason: `This section is full (${taken}/${section.capacity}). You can join its waitlist.`,
    };
  }
  return { ok: true };
}

// The five checks in the diagram's order.
const CHECKS = [
  (state, studentId, section) => checkHold(state, studentId),
  (state, studentId, section) => checkCompleted(state, studentId, section.courseId),
  (state, studentId, section) => checkTimeConflict(state, studentId, section.id),
  (state, studentId, section) => checkCreditLimit(state, studentId, section.courseId),
  (state, studentId, section) => checkCapacity(state, section.id),
];

// Every check except capacity — used when a waitlisted student's seat comes
// up, since a full section is exactly why they queued.
const ELIGIBILITY_CHECKS = CHECKS.slice(0, 4);

export function registerCourse(state, studentId, sectionId) {
  const section = byId(state.sections, sectionId);
  if (!section) return { ok: false, code: "MISSING", reason: "Section not found." };
  if (state.enrollments.some((e) => e.studentId === studentId && e.sectionId === sectionId)) {
    return { ok: false, code: "DUPLICATE", reason: "You are already registered in this section." };
  }
  for (const check of CHECKS) {
    const r = check(state, studentId, section);
    if (!r.ok) return r;
  }
  state.enrollments.push({ studentId, sectionId });
  // If the student had queued for this section, leave the waitlist.
  state.waitlists = state.waitlists.filter(
    (w) => !(w.sectionId === sectionId && w.studentId === studentId)
  );
  const course = byId(state.courses, section.courseId);
  return { ok: true, code: "REGISTERED", reason: `Registered in ${course.code} — ${course.title}.` };
}

export function dropCourse(state, studentId, sectionId) {
  const before = state.enrollments.length;
  state.enrollments = state.enrollments.filter(
    (e) => !(e.studentId === studentId && e.sectionId === sectionId)
  );
  if (state.enrollments.length === before) {
    return { ok: false, code: "NOT_ENROLLED", reason: "You are not registered in this section." };
  }
  const promotion = promoteFromWaitlist(state, sectionId);
  const course = byId(state.courses, byId(state.sections, sectionId).courseId);
  return { ok: true, code: "DROPPED", reason: `Dropped ${course.code}. The seat is free.`, promotion };
}

export function joinWaitlist(state, studentId, sectionId) {
  const section = byId(state.sections, sectionId);
  if (!section) return { ok: false, code: "MISSING", reason: "Section not found." };
  if (state.enrollments.some((e) => e.studentId === studentId && e.sectionId === sectionId)) {
    return { ok: false, code: "DUPLICATE", reason: "You are already registered in this section." };
  }
  if (state.waitlists.some((w) => w.sectionId === sectionId && w.studentId === studentId)) {
    return { ok: false, code: "QUEUED", reason: "You are already on this waitlist." };
  }
  // Only students who would be eligible — apart from the full seats — may queue.
  for (const check of ELIGIBILITY_CHECKS) {
    const r = check(state, studentId, section);
    if (!r.ok) return r;
  }
  state.waitlists.push({ sectionId, studentId, at: new Date().toISOString() });
  const position = state.waitlists.filter((w) => w.sectionId === sectionId).length;
  return { ok: true, code: "WAITLISTED", reason: `You are #${position} on the waitlist.`, position };
}

export function leaveWaitlist(state, studentId, sectionId) {
  state.waitlists = state.waitlists.filter(
    (w) => !(w.sectionId === sectionId && w.studentId === studentId)
  );
  return { ok: true, code: "LEFT", reason: "Removed from the waitlist." };
}

// When a seat frees, the next student in line is NOT promoted blindly:
// their hold, completed courses, conflicts and credit limit may all have
// changed since they queued. Re-run every check except capacity, skip anyone
// who no longer qualifies, and keep walking until someone passes or the
// list runs out.
export function promoteFromWaitlist(state, sectionId) {
  const section = byId(state.sections, sectionId);
  if (!section) return { promoted: [], skipped: [] };
  const promoted = [];
  const skipped = [];

  while (enrolledCount(state, sectionId) < section.capacity) {
    const queue = state.waitlists.filter((w) => w.sectionId === sectionId);
    if (queue.length === 0) break;
    const next = queue[0];
    let blocker = null;
    for (const check of ELIGIBILITY_CHECKS) {
      const r = check(state, next.studentId, section);
      if (!r.ok) {
        blocker = r;
        break;
      }
    }
    // Either way the head of the queue leaves it: enrolled if eligible,
    // skipped (with the reason kept) if not.
    state.waitlists = state.waitlists.filter((w) => w !== next);
    if (blocker) {
      skipped.push({ studentId: next.studentId, reason: blocker.reason, code: blocker.code });
    } else {
      state.enrollments.push({ studentId: next.studentId, sectionId });
      promoted.push({ studentId: next.studentId });
    }
  }
  return { promoted, skipped };
}

// ---------- admin operations ----------

// Force-enroll skips every check deliberately, one by one — including
// capacity, which is what "override" means on the diagram.
export function forceEnroll(state, studentId, sectionId) {
  if (state.enrollments.some((e) => e.studentId === studentId && e.sectionId === sectionId)) {
    return { ok: false, code: "DUPLICATE", reason: "Already enrolled in this section." };
  }
  state.enrollments.push({ studentId, sectionId });
  state.waitlists = state.waitlists.filter(
    (w) => !(w.sectionId === sectionId && w.studentId === studentId)
  );
  const section = byId(state.sections, sectionId);
  const course = byId(state.courses, section.courseId);
  return { ok: true, code: "FORCED", reason: `Force-enrolled in ${course.code} (all checks skipped).` };
}

// Delete Course includes Remove From Schedules & Waitlist on the diagram,
// so both are cleaned before the course disappears.
export function deleteCourse(state, courseId) {
  const sectionIds = state.sections.filter((s) => s.courseId === courseId).map((s) => s.id);
  const removedEnrollments = state.enrollments.filter((e) => sectionIds.includes(e.sectionId)).length;
  const removedWaitlists = state.waitlists.filter((w) => sectionIds.includes(w.sectionId)).length;

  state.enrollments = state.enrollments.filter((e) => !sectionIds.includes(e.sectionId));
  state.waitlists = state.waitlists.filter((w) => !sectionIds.includes(w.sectionId));
  state.sections = state.sections.filter((s) => s.courseId !== courseId);
  state.courses = state.courses.filter((c) => c.id !== courseId);

  return {
    ok: true,
    code: "DELETED",
    reason: `Course deleted. Removed from ${removedEnrollments} schedule(s) and ${removedWaitlists} waitlist entr${removedWaitlists === 1 ? "y" : "ies"}.`,
    removedEnrollments,
    removedWaitlists,
  };
}

export function adjustCapacity(state, sectionId, newCapacity) {
  const section = byId(state.sections, sectionId);
  section.capacity = Math.max(0, Number(newCapacity) || 0);
  const promotion = promoteFromWaitlist(state, sectionId);
  return { ok: true, code: "CAPACITY", reason: `Capacity set to ${section.capacity}.`, promotion };
}

// ---------- records ----------

export function gpa(state, studentId) {
  const rows = state.completed.filter((c) => c.studentId === studentId);
  let points = 0;
  let hours = 0;
  for (const row of rows) {
    const course = byId(state.courses, row.courseId);
    const credits = course ? course.credits : 3;
    points += (GRADE_POINTS[row.grade] ?? 0) * credits;
    hours += credits;
  }
  return hours === 0 ? 0 : Math.round((points / hours) * 100) / 100;
}

export function finishedHours(state, studentId) {
  return state.completed
    .filter((c) => c.studentId === studentId)
    .reduce((sum, c) => sum + (byId(state.courses, c.courseId)?.credits ?? 3), 0);
}

function fmt(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${String(m).padStart(2, "0")} ${ampm}`;
}
