// store.js — loads the mock tables into localStorage on first run and hands
// every page the same state object. The "no back end" stand-in for the
// database: read with load(), mutate through validation.js, persist with save().

import { users } from "./data/users.js";
import { courses } from "./data/courses.js";
import { sections, TERM } from "./data/sections.js";
import { enrollments, completed } from "./data/enrollments.js";
import { waitlists } from "./data/waitlists.js";
import { holds } from "./data/holds.js";

const STATE_KEY = "scrs-state-v1";
const SESSION_KEY = "scrs-session";
const THEME_KEY = "scrs-theme";

function seedState() {
  return {
    users: structuredClone(users),
    courses: structuredClone(courses),
    sections: structuredClone(sections),
    enrollments: structuredClone(enrollments),
    completed: structuredClone(completed),
    waitlists: structuredClone(waitlists),
    holds: structuredClone(holds),
    term: TERM,
  };
}

export function load() {
  const raw = localStorage.getItem(STATE_KEY);
  if (!raw) {
    const seeded = seedState();
    localStorage.setItem(STATE_KEY, JSON.stringify(seeded));
    return seeded;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const seeded = seedState();
    localStorage.setItem(STATE_KEY, JSON.stringify(seeded));
    return seeded;
  }
}

export function save(state) {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

export function resetDemo() {
  localStorage.removeItem(STATE_KEY);
  return load();
}

// ---------- session ----------

export function signIn(user) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
}

export function signOut() {
  sessionStorage.removeItem(SESSION_KEY);
}

export function currentUser(state) {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const { userId } = JSON.parse(raw);
    return state.users.find((u) => u.id === userId) ?? null;
  } catch {
    return null;
  }
}

// Everything except login and registration needs a signed-in mock user,
// as the diagram's authentication note requires.
export function requireAuth(state) {
  const user = currentUser(state);
  if (!user) {
    location.replace("index.html");
    return null;
  }
  return user;
}

// ---------- theme ----------

export function getTheme() {
  return localStorage.getItem(THEME_KEY) || "dark";
}

export function setTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.dataset.theme = theme;
}

export function applyTheme() {
  document.documentElement.dataset.theme = getTheme();
}

// ---------- lookup helpers ----------

export const byId = (list, id) => list.find((x) => x.id === id) ?? null;

export function sectionCourse(state, section) {
  return byId(state.courses, section.courseId);
}

export function enrolledCount(state, sectionId) {
  return state.enrollments.filter((e) => e.sectionId === sectionId).length;
}

export function seatsLeft(state, sectionId) {
  const section = byId(state.sections, sectionId);
  return section.capacity - enrolledCount(state, sectionId);
}

export function waitlistFor(state, sectionId) {
  return state.waitlists.filter((w) => w.sectionId === sectionId);
}

export function waitlistPosition(state, sectionId, studentId) {
  const queue = waitlistFor(state, sectionId);
  const idx = queue.findIndex((w) => w.studentId === studentId);
  return idx === -1 ? null : idx + 1;
}

export function fmtTime(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function fmtDays(days) {
  return days.join(" / ");
}
