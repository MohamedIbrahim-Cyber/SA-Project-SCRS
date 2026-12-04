// enrollments.js — mock "enrollments" table (who is registered in which
// section) plus the "completed courses" record used for GPA and the
// completed-course check.

export const enrollments = [
  // Mohamed — 15 registered credit hours (one course under his 18 limit).
  { studentId: "u-100", sectionId: "S-CS221-1" },
  { studentId: "u-100", sectionId: "S-CS250-1" },
  { studentId: "u-100", sectionId: "S-CS310-1" },
  { studentId: "u-100", sectionId: "S-MA202-1" },
  { studentId: "u-100", sectionId: "S-HU120-1" },

  // Shrouk — registered in Database Systems section 1.
  { studentId: "u-101", sectionId: "S-CS305-1" },

  // Ahmed and Nour fill the two capstone seats.
  { studentId: "u-102", sectionId: "S-CS399-1" },
  { studentId: "u-104", sectionId: "S-CS399-1" },

  // Karim is in Software Engineering, which clashes with Operating Systems —
  // that is what makes him ineligible when the waitlist promotes.
  { studentId: "u-103", sectionId: "S-CS315-1" },
];

// The full CS340 section: all 30 filler students (u-200 … u-229) enrolled.
for (let i = 200; i < 230; i++) {
  enrollments.push({ studentId: "u-" + i, sectionId: "S-CS340-1" });
}

// Completed courses with letter grades — drives GPA, finished hours, and
// the "cannot register for a course you already passed" check.
export const GRADE_POINTS = {
  A: 4.0, "A-": 3.7, "B+": 3.3, B: 3.0, "C+": 2.3, C: 2.0, D: 1.0, F: 0.0,
};

export const completed = [
  // Mohamed: 15 finished hours, GPA 3.53.
  { studentId: "u-100", courseId: "CS101", grade: "A" },
  { studentId: "u-100", courseId: "CS102", grade: "B+" },
  { studentId: "u-100", courseId: "MA101", grade: "A-" },
  { studentId: "u-100", courseId: "PH101", grade: "B" },
  { studentId: "u-100", courseId: "HU110", grade: "A" },

  { studentId: "u-101", courseId: "CS101", grade: "B+" },
  { studentId: "u-101", courseId: "MA101", grade: "B" },

  { studentId: "u-102", courseId: "CS101", grade: "A-" },
  { studentId: "u-103", courseId: "CS101", grade: "A" },
  { studentId: "u-104", courseId: "CS101", grade: "B" },
];
