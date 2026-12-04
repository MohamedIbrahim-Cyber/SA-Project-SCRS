// waitlists.js — mock "waitlist" table. Order in the array is queue order.

export const waitlists = [
  // CS340 is full; Karim queued first, Nour second. When a seat frees, the
  // promotion walk re-checks each student's eligibility in order: Karim now
  // clashes with CS315 on Tuesday, so he is skipped and Nour gets the seat.
  { sectionId: "S-CS340-1", studentId: "u-103", at: "2026-11-20T10:04:00" },
  { sectionId: "S-CS340-1", studentId: "u-104", at: "2026-11-21T14:41:00" },

  // Mohamed is queued for the full capstone; the delete-cascade demo clears it.
  { sectionId: "S-CS399-1", studentId: "u-100", at: "2026-11-22T12:15:00" },
];
