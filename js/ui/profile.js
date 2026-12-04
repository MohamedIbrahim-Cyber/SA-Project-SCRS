// profile.js — student profile summary (use case: View Profile Summary):
// GPA, finished and remaining credit hours, and the student's current
// courses, all computed from the mock enrollments.

import {
  load,
  save,
  requireAuth,
  applyTheme,
  byId,
  fmtTime,
  fmtDays,
} from "../store.js";
import { renderNav, mountFooter, toast } from "./nav.js";
import { gpa, finishedHours, registeredHours, dropCourse } from "../validation.js";

applyTheme();
let state = load();
const user = requireAuth(state);
if (user) renderNav(user, "profile.html");

const mount = document.getElementById("profile");

function render() {
  const value = gpa(state, user.id);
  const finished = finishedHours(state, user.id);
  const registered = registeredHours(state, user.id);
  const remaining = Math.max(0, user.programHours - finished - registered);
  const pct = Math.min(100, Math.round(((finished + registered) / user.programHours) * 100));
  const hold = state.holds.find((h) => h.studentId === user.id);

  const mine = state.enrollments
    .filter((e) => e.studentId === user.id)
    .map((e) => byId(state.sections, e.sectionId))
    .filter(Boolean);

  const queued = state.waitlists
    .map((w, i) => ({ ...w, pos: null }))
    .filter((w) => w.studentId === user.id)
    .map((w) => {
      const queue = state.waitlists.filter((x) => x.sectionId === w.sectionId);
      return { ...w, pos: queue.findIndex((x) => x.studentId === user.id) + 1 };
    });

  mount.innerHTML = `
    <div class="row between rise">
      <div class="row">
        <span class="avatar" style="width:64px;height:64px;font-size:22px">${user.name
          .split(" ")
          .map((w) => w[0])
          .slice(0, 2)
          .join("")
          .toUpperCase()}</span>
        <div>
          <h1 class="page-title" style="margin:0">${user.name}</h1>
          <p class="muted">${user.email} · ${user.role === "admin" ? "Administrator" : "Student"}</p>
        </div>
      </div>
      ${hold ? `<span class="badge badge-accent">Hold: ${hold.reason}</span>` : '<span class="badge badge-success">Record clear</span>'}
    </div>

    <div class="grid grid-3" style="margin-top:24px">
      <div class="card stat rise" style="--delay:.05s">
        <span class="value"><em>${value.toFixed(2)}</em></span>
        <span class="label">GPA</span>
      </div>
      <div class="card stat rise" style="--delay:.1s">
        <span class="value">${finished}<em> / ${user.programHours}</em></span>
        <span class="label">Finished hours</span>
      </div>
      <div class="card stat rise" style="--delay:.15s">
        <span class="value">${remaining}</span>
        <span class="label">Remaining hours</span>
      </div>
    </div>

    <div class="card rise" style="--delay:.2s;margin-top:16px">
      <div class="row between" style="margin-bottom:10px">
        <b>Program progress</b>
        <span class="muted">${finished + registered} of ${user.programHours} hours (${registered} in progress)</span>
      </div>
      <div class="progress"><i style="width:${pct}%"></i></div>
    </div>

    <h2 class="section-title">Current courses · ${registered} hours</h2>
    <div class="card rise" style="--delay:.25s">
      ${
        mine.length === 0
          ? '<p class="empty">No registrations yet. Browse the <a href="catalog.html">catalog</a>.</p>'
          : mine
              .map((s) => {
                const c = byId(state.courses, s.courseId);
                return `
                  <div class="list-row">
                    <div class="grow">
                      <div class="t">${c.code} — ${c.title}</div>
                      <div class="s">${fmtDays(s.days)} · ${fmtTime(s.start)}–${fmtTime(s.end)} · Room ${s.room} · ${c.credits} hours</div>
                    </div>
                    <button class="btn btn-danger btn-sm" data-drop="${s.id}">Drop</button>
                  </div>
                `;
              })
              .join("")
      }
    </div>

    ${
      queued.length > 0
        ? `
      <h2 class="section-title">Waitlists</h2>
      <div class="card rise" style="--delay:.3s">
        ${queued
          .map((w) => {
            const s = byId(state.sections, w.sectionId);
            if (!s) return "";
            const c = byId(state.courses, s.courseId);
            return `
              <div class="list-row">
                <div class="grow">
                  <div class="t">${c.code} — ${c.title}</div>
                  <div class="s">${fmtDays(s.days)} · ${fmtTime(s.start)}–${fmtTime(s.end)}</div>
                </div>
                <span class="badge badge-warn">#${w.pos} in queue</span>
              </div>
            `;
          })
          .join("")}
      </div>`
        : ""
    }

    <h2 class="section-title">Completed courses</h2>
    <div class="card rise" style="--delay:.35s">
      <table class="table">
        <thead><tr><th>Course</th><th>Title</th><th class="num">Hours</th><th class="num">Grade</th></tr></thead>
        <tbody>
          ${state.completed
            .filter((c) => c.studentId === user.id)
            .map((row) => {
              const c = byId(state.courses, row.courseId);
              return `<tr><td>${row.courseId}</td><td>${c ? c.title : "—"}</td><td class="num">${c ? c.credits : "—"}</td><td class="num">${row.grade}</td></tr>`;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

mount.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-drop]");
  if (!btn) return;
  const r = dropCourse(state, user.id, btn.dataset.drop);
  save(state);
  let msg = r.reason;
  if (r.ok && r.promotion) {
    for (const p of r.promotion.promoted) {
      msg += ` ${byId(state.users, p.studentId).name} was promoted from the waitlist.`;
    }
    for (const s of r.promotion.skipped) {
      msg += ` ${byId(state.users, s.studentId).name} was skipped: ${s.reason}`;
    }
  }
  toast(msg, r.ok ? "ok" : "err");
  render();
});

render();
mountFooter(document.getElementById("foot"));
