// admin.js — admin dashboard (use cases: Add/Update Course, Delete Course,
// Manage Course Capacity / Override, Manage Records / Holds).
// Delete cascades into schedules and waitlists; force-enroll skips the
// checks deliberately; capacity edits re-run waitlist promotion.

import {
  load,
  save,
  requireAuth,
  applyTheme,
  byId,
  enrolledCount,
  fmtTime,
  fmtDays,
  resetDemo,
} from "../store.js";
import { renderNav, mountFooter, toast } from "./nav.js";
import {
  gpa,
  finishedHours,
  registeredHours,
  forceEnroll,
  deleteCourse,
  adjustCapacity,
  dropCourse,
} from "../validation.js";

applyTheme();
let state = load();
const user = requireAuth(state);
if (user && user.role !== "admin") {
  location.replace("catalog.html");
}
if (user) renderNav(user, "admin.html");

const mount = document.getElementById("admin");
let tab = "courses";
let editingCourseId = null;
let selectedStudentId = "u-100";

const DAY_OPTIONS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function students() {
  return state.users.filter((u) => u.role === "student");
}

// ---------- Courses tab ----------

function courseFormHtml() {
  const c = editingCourseId ? byId(state.courses, editingCourseId) : null;
  return `
    <div class="card">
      <h3 style="margin-bottom:14px">${c ? `Edit ${c.code}` : "Add a course"}</h3>
      <form id="course-form" class="stack">
        <div class="form-row">
          <div class="field"><label>Code</label><input class="input" name="code" required value="${c?.code ?? ""}" placeholder="CS450" ${c ? "disabled" : ""}></div>
          <div class="field"><label>Title</label><input class="input" name="title" required value="${c?.title ?? ""}" placeholder="Course title"></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Department</label>
            <select class="select" name="dept">
              ${["CS", "MATH", "HUM", "SCI"].map((d) => `<option ${c?.dept === d ? "selected" : ""}>${d}</option>`).join("")}
            </select>
          </div>
          <div class="field"><label>Level</label>
            <select class="select" name="level">
              ${[1, 2, 3, 4].map((l) => `<option ${c?.level === l ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </div>
          <div class="field"><label>Credit hours</label><input class="input" name="credits" type="number" min="1" max="6" required value="${c?.credits ?? 3}"></div>
        </div>
        <div class="field"><label>Instructor</label><input class="input" name="instructor" required value="${c?.instructor ?? ""}" placeholder="Dr. …"></div>
        <div class="field"><label>Description</label><textarea class="input" name="description" rows="2" placeholder="One line about the course">${c?.description ?? ""}</textarea></div>
        <div class="row">
          <button class="btn btn-sm" type="submit">${c ? "Save changes" : "Add course"}</button>
          ${c ? '<button class="btn btn-ghost btn-sm" type="button" id="cancel-edit">Cancel</button>' : ""}
        </div>
      </form>
    </div>
  `;
}

function sectionsEditorHtml(courseId) {
  const secs = state.sections.filter((s) => s.courseId === courseId);
  return `
    <div class="card">
      <h3 style="margin-bottom:14px">Sections &amp; capacity</h3>
      ${secs
        .map(
          (s) => `
        <div class="list-row">
          <div class="grow">
            <div class="t">Section ${s.id.split("-").pop()} · ${fmtDays(s.days)} ${fmtTime(s.start)}–${fmtTime(s.end)} · ${s.room}</div>
            <div class="s">${enrolledCount(state, s.id)} enrolled · ${state.waitlists.filter((w) => w.sectionId === s.id).length} waitlisted</div>
          </div>
          <div class="row">
            <input class="input" style="width:92px" type="number" min="0" value="${s.capacity}" data-capacity="${s.id}">
            <button class="btn btn-quiet btn-sm" data-save-cap="${s.id}">Save</button>
          </div>
        </div>
      `
        )
        .join("")}
      <form id="section-form" class="stack" style="margin-top:16px">
        <b>Add a section</b>
        <div class="row">
          ${DAY_OPTIONS.map(
            (d) => `<label class="chip" style="padding:8px 14px"><input type="checkbox" name="days" value="${d}" style="accent-color:var(--color-accent)"> ${d}</label>`
          ).join("")}
        </div>
        <div class="form-row">
          <div class="field"><label>Start</label><input class="input" name="start" type="time" required value="10:00"></div>
          <div class="field"><label>End</label><input class="input" name="end" type="time" required value="11:30"></div>
          <div class="field"><label>Room</label><input class="input" name="room" required placeholder="B101"></div>
          <div class="field"><label>Capacity</label><input class="input" name="capacity" type="number" min="1" required value="30"></div>
        </div>
        <input type="hidden" name="courseId" value="${courseId}">
        <div><button class="btn btn-sm" type="submit">Add section</button></div>
      </form>
    </div>
  `;
}

function coursesTab() {
  return `
    <div class="grid" style="grid-template-columns:1fr;gap:16px">
      <div class="card">
        <table class="table">
          <thead>
            <tr><th>Code</th><th>Title</th><th class="num">Hours</th><th class="num">Sections</th><th class="num">Enrolled</th><th></th></tr>
          </thead>
          <tbody>
            ${state.courses
              .map((c) => {
                const secs = state.sections.filter((s) => s.courseId === c.id);
                const enrolled = secs.reduce((sum, s) => sum + enrolledCount(state, s.id), 0);
                return `
                <tr>
                  <td><b>${c.code}</b></td>
                  <td>${c.title}<div class="muted" style="font-size:13px">${c.instructor} · ${c.dept} ${c.level}</div></td>
                  <td class="num">${c.credits}</td>
                  <td class="num">${secs.length}</td>
                  <td class="num">${enrolled}</td>
                  <td style="white-space:nowrap;text-align:right">
                    <button class="btn btn-quiet btn-sm" data-edit="${c.id}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-del="${c.id}">Delete</button>
                  </td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
      ${courseFormHtml()}
      ${editingCourseId ? sectionsEditorHtml(editingCourseId) : ""}
    </div>
  `;
}

// ---------- Students tab ----------

function studentsTab() {
  const st = byId(state.users, selectedStudentId) ?? students()[0];
  selectedStudentId = st.id;
  const mine = state.enrollments
    .filter((e) => e.studentId === st.id)
    .map((e) => byId(state.sections, e.sectionId))
    .filter(Boolean);
  const hold = state.holds.find((h) => h.studentId === st.id);
  const queued = state.waitlists.filter((w) => w.studentId === st.id);

  return `
    <div class="grid" style="grid-template-columns:1fr;gap:16px">
      <div class="card">
        <div class="form-row" style="align-items:end">
          <div class="field">
            <label>Student record</label>
            <select class="select" id="student-picker">
              ${students()
                .map((u) => `<option value="${u.id}" ${u.id === st.id ? "selected" : ""}>${u.name} (${u.email})</option>`)
                .join("")}
            </select>
          </div>
          <div class="row" style="flex:0 0 auto">
            <span class="badge">GPA ${gpa(state, st.id).toFixed(2)}</span>
            <span class="badge">${finishedHours(state, st.id)} finished hrs</span>
            <span class="badge">${registeredHours(state, st.id)} registered hrs</span>
            ${hold ? '<span class="badge badge-accent">On hold</span>' : '<span class="badge badge-success">Clear</span>'}
          </div>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-bottom:8px">Registered sections</h3>
        ${
          mine.length === 0
            ? '<p class="empty">No registrations.</p>'
            : mine
                .map((s) => {
                  const c = byId(state.courses, s.courseId);
                  return `
                  <div class="list-row">
                    <div class="grow">
                      <div class="t">${c.code} — ${c.title}</div>
                      <div class="s">${fmtDays(s.days)} · ${fmtTime(s.start)}–${fmtTime(s.end)} · ${s.room}</div>
                    </div>
                    <button class="btn btn-danger btn-sm" data-admin-drop="${s.id}">Remove</button>
                  </div>`;
                })
                .join("")
        }
        ${
          queued.length > 0
            ? `<h3 style="margin:16px 0 8px">Waitlisted</h3>` +
              queued
                .map((w) => {
                  const s = byId(state.sections, w.sectionId);
                  if (!s) return "";
                  const c = byId(state.courses, s.courseId);
                  return `<div class="list-row"><div class="grow"><div class="t">${c.code} — ${c.title}</div><div class="s">${fmtDays(s.days)} · ${fmtTime(s.start)}–${fmtTime(s.end)}</div></div></div>`;
                })
                .join("")
            : ""
        }
        <h3 style="margin:16px 0 8px">Completed</h3>
        <p class="muted">
          ${state.completed
            .filter((c) => c.studentId === st.id)
            .map((c) => `${c.courseId} (${c.grade})`)
            .join(" · ") || "Nothing completed yet."}
        </p>
      </div>

      <div class="card">
        <h3 style="margin-bottom:6px">Force-enroll (override)</h3>
        <p class="muted" style="margin-bottom:14px">Skips every validation check on purpose, including capacity.</p>
        <form id="force-form" class="form-row" style="align-items:end">
          <div class="field">
            <label>Section</label>
            <select class="select" name="sectionId">
              ${state.sections
                .map((s) => {
                  const c = byId(state.courses, s.courseId);
                  return `<option value="${s.id}">${c.code} §${s.id.split("-").pop()} · ${fmtDays(s.days)} ${fmtTime(s.start)} · ${enrolledCount(state, s.id)}/${s.capacity}</option>`;
                })
                .join("")}
            </select>
          </div>
          <button class="btn btn-sm" type="submit" style="flex:0 0 auto">Force-enroll ${st.name.split(" ")[0]}</button>
        </form>
      </div>
    </div>
  `;
}

// ---------- Holds tab ----------

function holdsTab() {
  return `
    <div class="grid" style="grid-template-columns:1fr;gap:16px">
      <div class="card">
        <h3 style="margin-bottom:8px">Active holds</h3>
        ${
          state.holds.length === 0
            ? '<p class="empty">No holds. Every student can register.</p>'
            : state.holds
                .map((h) => {
                  const st = byId(state.users, h.studentId);
                  return `
                  <div class="list-row">
                    <div class="grow">
                      <div class="t">${st.name}</div>
                      <div class="s">${h.reason}</div>
                    </div>
                    <button class="btn btn-sm" data-release="${h.studentId}">Remove hold</button>
                  </div>`;
                })
                .join("")
        }
      </div>
      <div class="card">
        <h3 style="margin-bottom:14px">Place a hold</h3>
        <form id="hold-form" class="stack">
          <div class="field">
            <label>Student</label>
            <select class="select" name="studentId">
              ${students()
                .map((u) => `<option value="${u.id}">${u.name} (${u.email})</option>`)
                .join("")}
            </select>
          </div>
          <div class="field">
            <label>Reason</label>
            <input class="input" name="reason" required placeholder="e.g. Unpaid tuition balance">
          </div>
          <div><button class="btn btn-sm" type="submit">Place hold</button></div>
        </form>
      </div>
      <div class="card">
        <h3 style="margin-bottom:6px">Demo tools</h3>
        <p class="muted" style="margin-bottom:14px">Restore every mock table to the seeded scenarios from the plan.</p>
        <button class="btn btn-ghost btn-sm" id="reset-demo">Reset demo data</button>
      </div>
    </div>
  `;
}

// ---------- render + events ----------

function render() {
  mount.innerHTML = `
    <div class="tabs rise" role="tablist">
      <button data-tab="courses" class="${tab === "courses" ? "on" : ""}">Courses</button>
      <button data-tab="students" class="${tab === "students" ? "on" : ""}">Students &amp; override</button>
      <button data-tab="holds" class="${tab === "holds" ? "on" : ""}">Records &amp; holds</button>
    </div>
    <div style="margin-top:16px" class="rise" style="--delay:.05s">
      ${tab === "courses" ? coursesTab() : tab === "students" ? studentsTab() : holdsTab()}
    </div>
  `;
}

function timeToMinutes(v) {
  const [h, m] = v.split(":").map(Number);
  return h * 60 + m;
}

mount.addEventListener("click", (e) => {
  const tabBtn = e.target.closest("[data-tab]");
  if (tabBtn) {
    tab = tabBtn.dataset.tab;
    render();
    return;
  }

  const edit = e.target.closest("[data-edit]");
  if (edit) {
    editingCourseId = editingCourseId === edit.dataset.edit ? null : edit.dataset.edit;
    render();
    return;
  }

  if (e.target.closest("#cancel-edit")) {
    editingCourseId = null;
    render();
    return;
  }

  const del = e.target.closest("[data-del]");
  if (del) {
    const c = byId(state.courses, del.dataset.del);
    if (!confirm(`Delete ${c.code} — ${c.title}? This removes it from every schedule and waitlist.`)) return;
    const r = deleteCourse(state, c.id);
    save(state);
    if (editingCourseId === c.id) editingCourseId = null;
    toast(r.reason, "ok");
    render();
    return;
  }

  const saveCap = e.target.closest("[data-save-cap]");
  if (saveCap) {
    const input = mount.querySelector(`input[data-capacity="${saveCap.dataset.saveCap}"]`);
    const r = adjustCapacity(state, saveCap.dataset.saveCap, input.value);
    save(state);
    let msg = r.reason;
    for (const p of r.promotion.promoted) msg += ` ${byId(state.users, p.studentId).name} was promoted from the waitlist.`;
    for (const s of r.promotion.skipped) msg += ` ${byId(state.users, s.studentId).name} was skipped: ${s.reason}`;
    toast(msg, "ok");
    render();
    return;
  }

  const adminDrop = e.target.closest("[data-admin-drop]");
  if (adminDrop) {
    const r = dropCourse(state, selectedStudentId, adminDrop.dataset.adminDrop);
    save(state);
    let msg = r.reason;
    if (r.ok && r.promotion) {
      for (const p of r.promotion.promoted) msg += ` ${byId(state.users, p.studentId).name} was promoted from the waitlist.`;
      for (const s of r.promotion.skipped) msg += ` ${byId(state.users, s.studentId).name} was skipped: ${s.reason}`;
    }
    toast(msg, r.ok ? "ok" : "err");
    render();
    return;
  }

  const release = e.target.closest("[data-release]");
  if (release) {
    state.holds = state.holds.filter((h) => h.studentId !== release.dataset.release);
    save(state);
    toast("Hold removed. The student can register again.", "ok");
    render();
    return;
  }

  if (e.target.closest("#reset-demo")) {
    if (!confirm("Reset all mock data to the seeded demo scenarios?")) return;
    state = resetDemo();
    editingCourseId = null;
    toast("Demo data restored.", "ok");
    render();
  }
});

mount.addEventListener("change", (e) => {
  if (e.target.id === "student-picker") {
    selectedStudentId = e.target.value;
    render();
  }
});

mount.addEventListener("submit", (e) => {
  e.preventDefault();

  if (e.target.id === "course-form") {
    const f = e.target;
    if (editingCourseId) {
      const c = byId(state.courses, editingCourseId);
      c.title = f.title.value.trim();
      c.dept = f.dept.value;
      c.level = Number(f.level.value);
      c.credits = Number(f.credits.value);
      c.instructor = f.instructor.value.trim();
      c.description = f.description.value.trim();
      toast(`${c.code} updated.`, "ok");
    } else {
      const code = f.code.value.trim().toUpperCase();
      if (state.courses.some((c) => c.code === code)) {
        toast(`${code} already exists.`, "err");
        return;
      }
      state.courses.push({
        id: code,
        code,
        title: f.title.value.trim(),
        dept: f.dept.value,
        level: Number(f.level.value),
        credits: Number(f.credits.value),
        instructor: f.instructor.value.trim(),
        description: f.description.value.trim(),
      });
      toast(`${code} added. Add a section so students can register.`, "ok");
      editingCourseId = code;
    }
    save(state);
    render();
    return;
  }

  if (e.target.id === "section-form") {
    const f = e.target;
    const days = [...f.querySelectorAll('input[name="days"]:checked')].map((x) => x.value);
    if (days.length === 0) {
      toast("Pick at least one day.", "err");
      return;
    }
    const courseId = f.courseId.value;
    const n = state.sections.filter((s) => s.courseId === courseId).length + 1;
    state.sections.push({
      id: `S-${courseId}-${n}`,
      courseId,
      days: DAY_OPTIONS.filter((d) => days.includes(d)),
      start: timeToMinutes(f.start.value),
      end: timeToMinutes(f.end.value),
      room: f.room.value.trim(),
      instructor: byId(state.courses, courseId).instructor,
      capacity: Number(f.capacity.value),
      term: state.term,
    });
    save(state);
    toast(`Section ${n} added to ${courseId}.`, "ok");
    render();
    return;
  }

  if (e.target.id === "force-form") {
    const r = forceEnroll(state, selectedStudentId, e.target.sectionId.value);
    save(state);
    toast(r.reason, r.ok ? "ok" : "err");
    render();
    return;
  }

  if (e.target.id === "hold-form") {
    const studentId = e.target.studentId.value;
    const reason = e.target.reason.value.trim();
    if (state.holds.some((h) => h.studentId === studentId)) {
      toast("That student already has a hold.", "err");
      return;
    }
    state.holds.push({ studentId, reason, placedBy: user.id, at: new Date().toISOString() });
    save(state);
    toast(`Hold placed on ${byId(state.users, studentId).name}. Their registration is now blocked.`, "ok");
    render();
  }
});

render();
mountFooter(document.getElementById("foot"));
