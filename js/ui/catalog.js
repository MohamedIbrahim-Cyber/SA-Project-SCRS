// catalog.js — browse courses, search, and filter (use cases: Browse
// Courses, Search and Filter Courses). Client-side filter over the mock
// sections array; the search bar matches code, title, instructor.

import {
  load,
  requireAuth,
  applyTheme,
  seatsLeft,
  fmtTime,
  fmtDays,
  byId,
} from "../store.js";
import { renderNav, mountFooter } from "./nav.js";

applyTheme();
const state = load();
const user = requireAuth(state);
if (user) {
  renderNav(user, "catalog.html");
  mountFooter(document.getElementById("foot"));
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu"];

const filters = { q: "", dept: "", level: "", day: "" };

const grid = document.getElementById("grid");
const count = document.getElementById("count");

function sectionsOf(courseId) {
  return state.sections.filter((s) => s.courseId === courseId);
}

function matches(course) {
  const q = filters.q.trim().toLowerCase();
  if (q) {
    const hay = `${course.code} ${course.title} ${course.instructor}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  if (filters.dept && course.dept !== filters.dept) return false;
  if (filters.level && String(course.level) !== filters.level) return false;
  if (filters.day) {
    const secs = sectionsOf(course.id);
    if (!secs.some((s) => s.days.includes(filters.day))) return false;
  }
  return true;
}

function seatSummary(course) {
  const secs = sectionsOf(course.id);
  if (secs.length === 0) return { text: "No sections", full: true };
  const left = secs.reduce((sum, s) => sum + Math.max(0, seatsLeft(state, s.id)), 0);
  if (left === 0) return { text: "Full", full: true };
  return { text: `${left} seat${left === 1 ? "" : "s"} left`, full: false };
}

function render() {
  // The catalog shows what is actually on offer this term: courses with at
  // least one section. History-only courses (no sections) stay out.
  const offered = state.courses.filter((c) => sectionsOf(c.id).length > 0);
  const list = offered.filter(matches);
  count.textContent = `${list.length} of ${offered.length} courses · ${state.term}`;

  if (list.length === 0) {
    grid.innerHTML = `<div class="empty">No courses match. Try clearing a filter.</div>`;
    return;
  }

  grid.innerHTML = list
    .map((course, i) => {
      const secs = sectionsOf(course.id);
      const seats = seatSummary(course);
      const first = secs[0];
      const when = first
        ? `${fmtDays(first.days)} · ${fmtTime(first.start)}–${fmtTime(first.end)}`
        : "—";
      return `
        <a class="card course-card rise" style="--delay:${i * 0.04}s" href="course.html?course=${course.id}">
          <span class="code">${course.code} · ${course.dept} ${course.level}</span>
          <h3>${course.title}</h3>
          <div class="meta">
            <span>${course.instructor}</span>
            <span>${course.credits} credit hours · ${secs.length} section${secs.length === 1 ? "" : "s"}</span>
            <span>${when}${secs.length > 1 ? " +" : ""}</span>
          </div>
          <div class="foot">
            <span class="badge ${seats.full ? "badge-accent" : "badge-success"}">${seats.text}</span>
            <span class="badge">Details →</span>
          </div>
        </a>
      `;
    })
    .join("");
}

// Search
document.getElementById("q").addEventListener("input", (e) => {
  filters.q = e.target.value;
  render();
});

// Filter chips
function chipGroup(mountId, values, key) {
  const mount = document.getElementById(mountId);
  mount.innerHTML = values
    .map(([v, label]) => `<button class="chip" data-v="${v}">${label}</button>`)
    .join("");
  mount.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    const v = btn.dataset.v;
    filters[key] = filters[key] === v ? "" : v;
    mount.querySelectorAll(".chip").forEach((c) =>
      c.classList.toggle("on", c.dataset.v === filters[key])
    );
    render();
  });
}

chipGroup("dept-chips", [
  ["CS", "CS"],
  ["MATH", "Math"],
  ["HUM", "Humanities"],
  ["SCI", "Science"],
], "dept");
chipGroup("level-chips", [
  ["100", "level 1"],
  ["200", "level 2"],
  ["300", "level 3"],
  ["400", "level 4"],
], "level");
chipGroup("day-chips", DAYS.map((d) => [d, d]), "day");

render();
