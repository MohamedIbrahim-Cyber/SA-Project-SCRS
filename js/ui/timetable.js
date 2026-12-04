// timetable.js — weekly timetable grid (use case: View Weekly Timetable).
// Sunday-to-Saturday columns, hourly rows, registered sections drawn as
// blocks positioned from their start/end times.

import {
  load,
  requireAuth,
  applyTheme,
  byId,
  fmtTime,
  fmtDays,
  waitlistPosition,
} from "../store.js";
import { renderNav, mountFooter } from "./nav.js";

applyTheme();
const state = load();
const user = requireAuth(state);
if (user) renderNav(user, "timetable.html");

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_START = 8 * 60; // 8:00
const DAY_END = 20 * 60; // 20:00
const HOUR_PX = 56;

const BLOCK_COLORS = ["a", "b", "c", "d", "e"];

function render() {
  const wrap = document.getElementById("tt");
  const hours = [];
  for (let t = DAY_START; t < DAY_END; t += 60) hours.push(t);

  const mine = state.enrollments
    .filter((e) => e.studentId === user.id)
    .map((e) => byId(state.sections, e.sectionId))
    .filter(Boolean);

  const colorOf = new Map();
  let ci = 0;
  for (const s of mine) {
    if (!colorOf.has(s.courseId)) {
      colorOf.set(s.courseId, BLOCK_COLORS[ci++ % BLOCK_COLORS.length]);
    }
  }

  const header = `
    <div class="corner"></div>
    ${DAYS.map((d) => `<div class="day-head">${d}</div>`).join("")}
  `;

  const body = hours
    .map(
      (t) => `
      <div class="time-cell">${fmtTime(t)}</div>
      ${DAYS.map(() => `<div class="slot" style="height:${HOUR_PX}px"></div>`).join("")}
    `
    )
    .join("");

  wrap.innerHTML = header + body;

  // Blocks overlay: position against the grid's padding box.
  const gridHeight = wrap.offsetHeight;
  const gridWidth = wrap.offsetWidth;
  const timeCol = 64; // matches CSS grid-template-columns first track
  const headerH = 48;
  const colW = (gridWidth - timeCol) / 7;

  for (const s of mine) {
    const c = byId(state.courses, s.courseId);
    const letter = colorOf.get(s.courseId);
    for (const day of s.days) {
      const di = DAYS.indexOf(day);
      const top = headerH + ((s.start - DAY_START) / 60) * HOUR_PX;
      const height = ((s.end - s.start) / 60) * HOUR_PX;
      const left = timeCol + di * colW;
      const block = document.createElement("div");
      block.className = "tt-block";
      block.style.cssText = `top:${top + 2}px;left:${left + 3}px;width:${colW - 6}px;height:${height - 4}px;background:var(--block-${letter});color:var(--on-block-${letter})`;
      block.innerHTML = `<b>${c.code}</b><span>${c.title}</span><span>${fmtTime(s.start)}–${fmtTime(s.end)} · ${s.room}</span>`;
      wrap.appendChild(block);
    }
  }

  // Waitlisted sections listed under the grid.
  const queued = state.waitlists.filter((w) => w.studentId === user.id);
  const note = document.getElementById("tt-note");
  if (queued.length > 0) {
    note.innerHTML = queued
      .map((w) => {
        const s = byId(state.sections, w.sectionId);
        if (!s) return "";
        const c = byId(state.courses, s.courseId);
        const pos = waitlistPosition(state, w.sectionId, user.id);
        return `<span class="badge badge-warn">${c.code} (${fmtDays(s.days)} ${fmtTime(s.start)}–${fmtTime(s.end)}) — waitlist #${pos}, not on the grid yet</span>`;
      })
      .join(" ");
  } else {
    note.innerHTML = "";
  }
}

render();
mountFooter(document.getElementById("foot"));
