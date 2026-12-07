// data.js - the fake "database". Plain lists (arrays) of plain objects.
// Every other file reads these lists; none of them talk to a real server.
// A list is written with [ ], an object with { name: value }.

// ===== users =====
// users.js - mock "users" table.
// Class-diagram shape: a User record with a role, extended by Student
// (creditLimit, programHours) and Administrator.

var users = [
  {
    id: "u-admin",
    role: "admin",
    name: "Dr. Dina Rashad",
    email: "admin@scrs.edu",
    password: "admin123",
  },
  {
    id: "u-100",
    role: "student",
    name: "Mohamed Ibrahim",
    email: "mohamed@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132,
  },
  {
    id: "u-101",
    role: "student",
    name: "Shrouk Ezzat",
    email: "shrouk@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132,
  },
  {
    id: "u-102",
    role: "student",
    name: "Ahmed Samy",
    email: "ahmed@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132,
  },
  {
    id: "u-103",
    role: "student",
    name: "Karim Adel",
    email: "karim@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132,
  },
  {
    id: "u-104",
    role: "student",
    name: "Nour Hassan",
    email: "nour@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132,
  },
];

var fillerNames = [
  "Omar Khaled", "Mariam Said", "Youssef Tarek", "Salma Ashraf",
  "Mostafa Gamal", "Farida Hany", "Kareem Magdy", "Habiba Sherif",
  "Ziad Wael", "Laila Emad", "Ali Mahmoud", "Jana Hosam",
  "Seif Amr", "Menna Fady", "Adham Nader", "Malak Bassem",
  "Tamer Fouad", "Rana Hisham", "Eyad Sameh", "Nada Lotfy",
  "Fares Hatem", "Sara Ayman", "Hamza Reda", "Dina Wagih",
  "Yassin Shawky", "Lina Medhat", "Omar Essam", "Aya Kamal",
  "Zeyad Samir", "Nourhan Atef",
];

// Make 30 extra students so the full class (CS340) has a realistic roster.
// A "for" loop repeats the code inside { } once for every name in the list.
for (var n = 0; n < fillerNames.length; n++) {
  var fillerName = fillerNames[n];
  users.push({
    id: "u-" + (200 + n),
    role: "student",
    name: fillerName,
    // "Omar Khaled" becomes "omar.khaled@scrs.edu"
    email: fillerName.toLowerCase().split(" ").join(".") + "@scrs.edu",
    password: "pass123",
    creditLimit: 18,
    programHours: 132
  });
}

// ===== courses =====
// courses.js - mock "courses" table (the catalog of what the university offers).

var courses = [
  {
    id: "CS101",
    code: "CS101",
    title: "Introduction to Programming",
    dept: "CS",
    level: 100,
    credits: 3,
    instructor: "Dr. Hoda Mansour",
    description:
      "Programming fundamentals with Python: variables, control flow, functions, and basic data structures.",
  },
  {
    id: "CS102",
    code: "CS102",
    title: "Programming II",
    dept: "CS",
    level: 100,
    credits: 3,
    instructor: "Dr. Hoda Mansour",
    description:
      "Object-oriented programming, error handling, and working with files and libraries.",
  },
  {
    id: "MA101",
    code: "MA101",
    title: "Calculus I",
    dept: "MATH",
    level: 100,
    credits: 3,
    instructor: "Dr. Samy Adib",
    description: "Limits, derivatives, and integrals of single-variable functions.",
  },
  {
    id: "HU110",
    code: "HU110",
    title: "Communication Skills",
    dept: "HUM",
    level: 100,
    credits: 2,
    instructor: "Dr. Heba Lotfy",
    description: "Academic writing, presentations, and teamwork communication.",
  },
  {
    id: "PH101",
    code: "PH101",
    title: "Physics I",
    dept: "SCI",
    level: 100,
    credits: 4,
    instructor: "Dr. Amr Zakaria",
    description: "Classical mechanics, waves, and thermodynamics with labs.",
  },
  {
    id: "CS221",
    code: "CS221",
    title: "Data Structures",
    dept: "CS",
    level: 200,
    credits: 3,
    instructor: "Dr. Tamer Nabil",
    description:
      "Lists, stacks, queues, trees, and graphs, with complexity analysis for each.",
  },
  {
    id: "CS250",
    code: "CS250",
    title: "Computer Architecture",
    dept: "CS",
    level: 200,
    credits: 3,
    instructor: "Dr. Maged Boles",
    description:
      "Instruction sets, datapath and control, memory hierarchies, and pipelining.",
  },
  {
    id: "MA202",
    code: "MA202",
    title: "Linear Algebra",
    dept: "MATH",
    level: 200,
    credits: 3,
    instructor: "Dr. Samy Adib",
    description: "Vectors, matrices, determinants, eigenvalues, and applications.",
  },
  {
    id: "HU120",
    code: "HU120",
    title: "Technical Writing",
    dept: "HUM",
    level: 200,
    credits: 3,
    instructor: "Dr. Heba Lotfy",
    description: "Reports, documentation, and technical presentations for engineers.",
  },
  {
    id: "MA201",
    code: "MA201",
    title: "Discrete Mathematics",
    dept: "MATH",
    level: 200,
    credits: 4,
    instructor: "Dr. Samy Adib",
    description:
      "Logic, sets, relations, combinatorics, and graph theory for computing.",
  },
  {
    id: "CS310",
    code: "CS310",
    title: "Computer Networks",
    dept: "CS",
    level: 300,
    credits: 3,
    instructor: "Dr. Wael Khedr",
    description:
      "Network layers, TCP/IP, routing, and socket programming basics.",
  },
  {
    id: "SA301",
    code: "SA301",
    title: "System Analysis & Design",
    dept: "CS",
    level: 300,
    credits: 3,
    instructor: "Dr. Rania Fahmy",
    description:
      "Requirements, use case modeling, DFDs, and the analysis-to-design workflow.",
  },
  {
    id: "CS305",
    code: "CS305",
    title: "Database Systems",
    dept: "CS",
    level: 300,
    credits: 3,
    instructor: "Dr. Khaled Samir",
    description:
      "Relational modeling, SQL, normalization, transactions, and indexing.",
  },
  {
    id: "CS315",
    code: "CS315",
    title: "Software Engineering",
    dept: "CS",
    level: 300,
    credits: 3,
    instructor: "Dr. Rania Fahmy",
    description:
      "Process models, testing, versioning, and team project practices.",
  },
  {
    id: "CS340",
    code: "CS340",
    title: "Operating Systems",
    dept: "CS",
    level: 300,
    credits: 3,
    instructor: "Dr. Mona Aziz",
    description:
      "Processes, scheduling, memory management, file systems, and concurrency.",
  },
  {
    id: "CS399",
    code: "CS399",
    title: "Capstone Project",
    dept: "CS",
    level: 400,
    credits: 3,
    instructor: "Dr. Mona Aziz",
    description:
      "A supervised semester project: proposal, milestones, and final demo.",
  },
];

// ===== sections =====
// sections.js - mock "sections" table: the actual offerings of a course this
// term, with days, times (minutes from midnight), room, and capacity.

var TERM = "Fall 2026";

var sections = [
  // CS101 - Mohamed already completed this course; still on offer so the
  // completed-course check has something to refuse.
  { id: "S-CS101-1", courseId: "CS101", days: ["Mon", "Wed"], start: 600, end: 690, room: "A101", instructor: "Dr. Hoda Mansour", capacity: 30, term: TERM },

  // Mohamed's current registrations (15 hours in total).
  { id: "S-CS221-1", courseId: "CS221", days: ["Sun", "Tue"], start: 600, end: 690, room: "B204", instructor: "Dr. Tamer Nabil", capacity: 30, term: TERM },
  { id: "S-CS250-1", courseId: "CS250", days: ["Sun", "Tue"], start: 840, end: 930, room: "B301", instructor: "Dr. Maged Boles", capacity: 30, term: TERM },
  { id: "S-CS310-1", courseId: "CS310", days: ["Mon", "Wed"], start: 720, end: 810, room: "B208", instructor: "Dr. Wael Khedr", capacity: 30, term: TERM },
  { id: "S-MA202-1", courseId: "MA202", days: ["Thu"], start: 840, end: 1020, room: "A210", instructor: "Dr. Samy Adib", capacity: 30, term: TERM },
  { id: "S-HU120-1", courseId: "HU120", days: ["Wed"], start: 840, end: 930, room: "C104", instructor: "Dr. Heba Lotfy", capacity: 30, term: TERM },

  // SA301 overlaps CS221 on Tuesday (11:00 vs 10:00-11:30) - time-conflict demo.
  { id: "S-SA301-1", courseId: "SA301", days: ["Tue", "Thu"], start: 660, end: 750, room: "C110", instructor: "Dr. Rania Fahmy", capacity: 30, term: TERM },

  // CS305 - the happy-path target. Section 1 clashes with CS250/HU120 for
  // Mohamed, section 2 fits, which shows checking happens per section.
  { id: "S-CS305-1", courseId: "CS305", days: ["Sun", "Wed"], start: 840, end: 930, room: "B105", instructor: "Dr. Khaled Samir", capacity: 30, term: TERM },
  { id: "S-CS305-2", courseId: "CS305", days: ["Mon", "Wed"], start: 600, end: 690, room: "B106", instructor: "Dr. Khaled Samir", capacity: 30, term: TERM },

  // CS315 - Karim is registered here; it clashes with CS340 on Tuesday.
  { id: "S-CS315-1", courseId: "CS315", days: ["Tue", "Thu"], start: 720, end: 810, room: "C201", instructor: "Dr. Rania Fahmy", capacity: 30, term: TERM },

  // CS340 - seeded FULL (30/30) with a waitlist of [Karim, Nour].
  { id: "S-CS340-1", courseId: "CS340", days: ["Sun", "Tue"], start: 720, end: 810, room: "D305", instructor: "Dr. Mona Aziz", capacity: 30, term: TERM },

  // MA201 - 4 credits; Mohamed at 15/18 hours, so this is the credit-limit demo.
  { id: "S-MA201-1", courseId: "MA201", days: ["Mon", "Wed"], start: 510, end: 600, room: "A112", instructor: "Dr. Samy Adib", capacity: 30, term: TERM },

  // CS399 - tiny capstone with registrations and a waitlist; delete-cascade demo.
  { id: "S-CS399-1", courseId: "CS399", days: ["Wed"], start: 960, end: 1140, room: "Lab 3", instructor: "Dr. Mona Aziz", capacity: 2, term: TERM },
];

// ===== enrollments =====
// enrollments.js - mock "enrollments" table (who is registered in which
// section) plus the "completed courses" record used for GPA and the
// completed-course check.

var enrollments = [
  // Mohamed - 15 registered credit hours (one course under his 18 limit).
  { studentId: "u-100", sectionId: "S-CS221-1" },
  { studentId: "u-100", sectionId: "S-CS250-1" },
  { studentId: "u-100", sectionId: "S-CS310-1" },
  { studentId: "u-100", sectionId: "S-MA202-1" },
  { studentId: "u-100", sectionId: "S-HU120-1" },

  // Shrouk - registered in Database Systems section 1.
  { studentId: "u-101", sectionId: "S-CS305-1" },

  // Ahmed and Nour fill the two capstone seats.
  { studentId: "u-102", sectionId: "S-CS399-1" },
  { studentId: "u-104", sectionId: "S-CS399-1" },

  // Karim is in Software Engineering, which clashes with Operating Systems —
  // that is what makes him ineligible when the waitlist promotes.
  { studentId: "u-103", sectionId: "S-CS315-1" },
];

// The full CS340 section: all 30 filler students (u-200 … u-229) enrolled.
for (var i = 200; i < 230; i++) {
  enrollments.push({ studentId: "u-" + i, sectionId: "S-CS340-1" });
}

// Completed courses with letter grades - drives GPA, finished hours, and
// the "cannot register for a course you already passed" check.
var GRADE_POINTS = {
  A: 4.0, "A-": 3.7, "B+": 3.3, B: 3.0, "C+": 2.3, C: 2.0, D: 1.0, F: 0.0,
};

var completed = [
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

// ===== holds =====
// holds.js - mock "holds" table. Any hold blocks that student's registration
// until the admin removes it.

var holds = [
  {
    studentId: "u-101",
    reason: "Unpaid tuition balance - contact the registrar office.",
    placedBy: "u-admin",
    at: "2026-11-18T09:00:00",
  },
];

// ===== waitlists =====
// waitlists.js - mock "waitlist" table. Order in the array is queue order.

var waitlists = [
  // CS340 is full; Karim queued first, Nour second. When a seat frees, the
  // promotion walk re-checks each student's eligibility in order: Karim now
  // clashes with CS315 on Tuesday, so he is skipped and Nour gets the seat.
  { sectionId: "S-CS340-1", studentId: "u-103", at: "2026-11-20T10:04:00" },
  { sectionId: "S-CS340-1", studentId: "u-104", at: "2026-11-21T14:41:00" },

  // Mohamed is queued for the full capstone; the delete-cascade demo clears it.
  { sectionId: "S-CS399-1", studentId: "u-100", at: "2026-11-22T12:15:00" },
];


// ===== extra fields from the class diagram =====
// Course.prerequisites: shown on the course page as information only
// (the checks in validation.js do not use it).
for (var c = 0; c < courses.length; c++) {
  courses[c].prerequisites = "None";
}
// Hold.type: what kind of hold it is.
for (var h = 0; h < holds.length; h++) {
  holds[h].type = "Financial";
}

// Hold.holdID and Hold.isActive: a hold keeps its own id and an active flag.
// Removing a hold sets isActive to false instead of deleting the row.
for (var h2 = 0; h2 < holds.length; h2++) {
  holds[h2].id = "h-" + (h2 + 1);
  holds[h2].isActive = true;
}

// Enrollment.enrollmentID and Enrollment.status: a new row is confirmed, and
// dropping a course cancels the row (status "cancelled") instead of removing it.
for (var en = 0; en < enrollments.length; en++) {
  enrollments[en].id = "e-" + (en + 1);
  enrollments[en].status = "confirmed";
}

// Waitlist.waitlistID and Waitlist.position: the id of the entry and its place
// in that section's queue (1 = first). store.js renumbers them on every change.
for (var wl = 0; wl < waitlists.length; wl++) {
  waitlists[wl].id = "w-" + (wl + 1);
  var wlPlace = 1;
  for (var wlBefore = 0; wlBefore < wl; wlBefore++) {
    if (waitlists[wlBefore].sectionId === waitlists[wl].sectionId) {
      wlPlace = wlPlace + 1;
    }
  }
  waitlists[wl].position = wlPlace;
}

// Section.enrolledCount: the stored number of students in each section.
for (var sec = 0; sec < sections.length; sec++) {
  var secCount = 0;
  for (var secEn = 0; secEn < enrollments.length; secEn++) {
    if (enrollments[secEn].sectionId === sections[sec].id && enrollments[secEn].status === "confirmed") {
      secCount = secCount + 1;
    }
  }
  sections[sec].enrolledCount = secCount;
}

// Course.semester: the term the catalogue entry belongs to.
for (var cs = 0; cs < courses.length; cs++) {
  courses[cs].semester = TERM;
}
