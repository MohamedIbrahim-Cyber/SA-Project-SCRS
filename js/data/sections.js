// sections.js — mock "sections" table: the actual offerings of a course this
// term, with days, times (minutes from midnight), room, and capacity.

export const TERM = "Fall 2026";

export const sections = [
  // CS101 — Mohamed already completed this course; still on offer so the
  // completed-course check has something to refuse.
  { id: "S-CS101-1", courseId: "CS101", days: ["Mon", "Wed"], start: 600, end: 690, room: "A101", instructor: "Dr. Hoda Mansour", capacity: 30, term: TERM },

  // Mohamed's current registrations (15 hours in total).
  { id: "S-CS221-1", courseId: "CS221", days: ["Sun", "Tue"], start: 600, end: 690, room: "B204", instructor: "Dr. Tamer Nabil", capacity: 30, term: TERM },
  { id: "S-CS250-1", courseId: "CS250", days: ["Sun", "Tue"], start: 840, end: 930, room: "B301", instructor: "Dr. Maged Boles", capacity: 30, term: TERM },
  { id: "S-CS310-1", courseId: "CS310", days: ["Mon", "Wed"], start: 720, end: 810, room: "B208", instructor: "Dr. Wael Khedr", capacity: 30, term: TERM },
  { id: "S-MA202-1", courseId: "MA202", days: ["Thu"], start: 840, end: 1020, room: "A210", instructor: "Dr. Samy Adib", capacity: 30, term: TERM },
  { id: "S-HU120-1", courseId: "HU120", days: ["Wed"], start: 840, end: 930, room: "C104", instructor: "Dr. Heba Lotfy", capacity: 30, term: TERM },

  // SA301 overlaps CS221 on Tuesday (11:00 vs 10:00-11:30) — time-conflict demo.
  { id: "S-SA301-1", courseId: "SA301", days: ["Tue", "Thu"], start: 660, end: 750, room: "C110", instructor: "Dr. Rania Fahmy", capacity: 30, term: TERM },

  // CS305 — the happy-path target. Section 1 clashes with CS250/HU120 for
  // Mohamed, section 2 fits, which shows checking happens per section.
  { id: "S-CS305-1", courseId: "CS305", days: ["Sun", "Wed"], start: 840, end: 930, room: "B105", instructor: "Dr. Khaled Samir", capacity: 30, term: TERM },
  { id: "S-CS305-2", courseId: "CS305", days: ["Mon", "Wed"], start: 600, end: 690, room: "B106", instructor: "Dr. Khaled Samir", capacity: 30, term: TERM },

  // CS315 — Karim is registered here; it clashes with CS340 on Tuesday.
  { id: "S-CS315-1", courseId: "CS315", days: ["Tue", "Thu"], start: 720, end: 810, room: "C201", instructor: "Dr. Rania Fahmy", capacity: 30, term: TERM },

  // CS340 — seeded FULL (30/30) with a waitlist of [Karim, Nour].
  { id: "S-CS340-1", courseId: "CS340", days: ["Sun", "Tue"], start: 720, end: 810, room: "D305", instructor: "Dr. Mona Aziz", capacity: 30, term: TERM },

  // MA201 — 4 credits; Mohamed at 15/18 hours, so this is the credit-limit demo.
  { id: "S-MA201-1", courseId: "MA201", days: ["Mon", "Wed"], start: 510, end: 600, room: "A112", instructor: "Dr. Samy Adib", capacity: 30, term: TERM },

  // CS399 — tiny capstone with registrations and a waitlist; delete-cascade demo.
  { id: "S-CS399-1", courseId: "CS399", days: ["Wed"], start: 960, end: 1140, room: "Lab 3", instructor: "Dr. Mona Aziz", capacity: 2, term: TERM },
];
