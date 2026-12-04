// course.js — course details plus the registration flow (use cases: View
// Course Details, Register For Course, Drop Course, Join Waitlist).
// Register / Drop / Join Waitlist buttons call validation.js and show the
// exact check that refused, so every failure is visible and explainable.

import {
  load,
  save,
  requireAuth,
  applyTheme,
  byId,
  seatsLeft,
  enrolledCount,
  waitlistPosition,
  fmtTime,
  fmtDays,
} from "../store.js";
import { renderNav, mountFooter, toast } from "./nav.js";
import {
  registerCourse,
  dropCourse,
  joinWaitlist,
  leaveWaitlist,
} from "../validation.js";

applyTheme();
let state = load();
const user = requireAuth(state);
if (user) renderNav(user, "catalog.html");

const params = new URLSearchParams(location.search);
const course = byId(state.courses, params.get("course"));

const head = document.getElementById("head");
const sectionsMount = document.getElementById("sections");

function myEnrollment(sectionId) {
  return state.enrollments.some((e) => e.studentId === user.id && e.sectionId === sectionId);
}

function render() {
  if (!course) {
    head.innerHTML = `<div class="empty">Course not found. <a href="catalog.html">Back to catalog</a></div>`;
    sectionsMount.innerHTML = "";
    return;
  }

  const sections = state.sections.filter((s) => s.courseId === course.id);

  head.innerHTML = `
    <div class="detail-head rise">
      <div>
        <span class="code">${course.code} · ${course.dept} ${course.level} · ${course.credits} credit hours</span>
        <h1>${course.title}</h1>
      </div>
      <a class="btn btn-ghost btn-sm" href="catalog.html">← Catalog</a>
    </div>
    <p class="page-sub rise" style="--delay:.05s">${course.description}</p>
    <div class="meta-grid rise" style="--delay:.1s">
      <div class="cell"><span class="k">Term</span><span class="v">${state.term}</span></div>
      <div class="cell"><span class="k">Instructor</span><span class="v">${course.instructor}</span></div>
      <div class="cell"><span class="k">Sections</span><span class="v">${sections.length}</span></div>
    </div>
  `;

  sectionsMount.innerHTML = sections
    .map((s, i) => {
      const taken = enrolledCount(state, s.id);
      const left = seatsLeft(state, s.id);
      const enrolled = myEnrollment(s.id);
      const pos = waitlistPosition(state, s.id, user.id);
      const queueLen = state.waitlists.filter((w) => w.sectionId === s.id).length;

      let action;
      if (user.role === "admin") {
        action = `<span class="badge">${taken}/${s.capacity} enrolled</span>`;
      } else if (enrolled) {
        action = `<button class="btn btn-danger btn-sm" data-drop="${s.id}">Drop</button>`;
      } else if (pos !== null) {
        action = `
          <span class="badge badge-warn">Waitlist #${pos} of ${queueLen}</span>
          <button class="btn btn-quiet btn-sm" data-leave="${s.id}">Leave waitlist</button>`;
      } else if (left > 0) {
        action = `<button class="btn btn-sm" data-register="${s.id}">Register</button>`;
      } else {
        action = `<button class="btn btn-sm" data-waitlist="${s.id}">Join Waitlist</button>`;
      }

      const seatsBadge =
        left > 0
          ? `<span class="badge badge-success">${left} of ${s.capacity} seats left</span>`
          : `<span class="badge badge-accent">Full · ${taken}/${s.capacity}</span>`;

      return `
        <div class="card rise" style="--delay:${0.15 + i * 0.05}s">
          <div class="row between">
            <div>
              <h3>Section ${s.id.split("-").pop()}</h3>
              <p class="muted">${fmtDays(s.days)} · ${fmtTime(s.start)}–${fmtTime(s.end)} · Room ${s.room}</p>
              <p class="muted">${s.instructor}</p>
            </div>
            <div class="row">${seatsBadge}${enrolled ? '<span class="badge badge-success">Registered</span>' : ""}${action}</div>
          </div>
          <div class="result" data-result="${s.id}" style="margin-top:12px"></div>
        </div>
      `;
    })
    .join("");
}

function showResult(sectionId, r) {
  const el = sectionsMount.querySelector(`[data-result="${sectionId}"]`);
  if (!el) return;
  el.innerHTML = r
    ? `<div class="banner ${r.ok ? "banner-ok" : "banner-error"}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          ${r.ok ? '<path d="M20 6 9 17l-5-5"/>' : '<circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/>'}
        </svg>
        <span>${r.reason}</span>
      </div>`
    : "";
}

function promotionText(p) {
  if (!p || (p.promoted.length === 0 && p.skipped.length === 0)) return "";
  const parts = [];
  for (const pr of p.promoted) {
    const st = byId(state.users, pr.studentId);
    parts.push(`${st.name} was promoted from the waitlist into the freed seat.`);
  }
  for (const sk of p.skipped) {
    const st = byId(state.users, sk.studentId);
    parts.push(`${st.name} was skipped on the waitlist: ${sk.reason}`);
  }
  return parts.join(" ");
}

sectionsMount.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  let r = null;
  let sectionId = null;
  let extra = "";

  if (btn.dataset.register) {
    sectionId = btn.dataset.register;
    r = registerCourse(state, user.id, sectionId);
    if (!r.ok && r.code === "FULL") {
      // Capacity failed: switch the button to Join Waitlist on re-render.
      toast("Section is full — you can join the waitlist.", "err");
    }
  } else if (btn.dataset.drop) {
    sectionId = btn.dataset.drop;
    r = dropCourse(state, user.id, sectionId);
    extra = r.ok ? promotionText(r.promotion) : "";
  } else if (btn.dataset.waitlist) {
    sectionId = btn.dataset.waitlist;
    r = joinWaitlist(state, user.id, sectionId);
  } else if (btn.dataset.leave) {
    sectionId = btn.dataset.leave;
    r = leaveWaitlist(state, user.id, sectionId);
  }

  if (!r) return;
  save(state);
  render();
  const msg = extra ? `${r.reason} ${extra}` : r.reason;
  showResult(sectionId, { ...r, reason: msg });
  toast(msg, r.ok ? "ok" : "err");
});

render();
mountFooter(document.getElementById("foot"));
