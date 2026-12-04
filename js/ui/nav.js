// nav.js — shared glass pill navigation (from Mohamed's nav template),
// role-aware links, theme toggle, logout. Injected into #nav on every page.

import { getTheme, setTheme, signOut } from "../store.js";

const ICONS = {
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/></svg>',
  logout:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>',
};

const LINKS = {
  student: [
    ["catalog.html", "Catalog"],
    ["timetable.html", "Timetable"],
    ["profile.html", "Profile"],
  ],
  admin: [["admin.html", "Dashboard"]],
};

export function renderNav(user, active) {
  const mount = document.getElementById("nav");
  if (!mount || !user) return;

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const links = (LINKS[user.role] ?? LINKS.student)
    .map(
      ([href, label]) =>
        `<a href="${href}" class="${href === active ? "active" : ""}">${label}</a>`
    )
    .join("");

  mount.innerHTML = `
    <nav class="nav">
      <a class="nav-logo" href="${user.role === "admin" ? "admin.html" : "catalog.html"}">
        <span class="dot"></span><span class="name">SCRS</span>
      </a>
      <div class="nav-links">${links}</div>
      <div class="nav-user">
        <button class="icon-btn" id="theme-toggle" title="Toggle theme" aria-label="Toggle theme">
          ${getTheme() === "dark" ? ICONS.sun : ICONS.moon}
        </button>
        <span class="avatar" title="${user.name}">${initials}</span>
        <button class="icon-btn" id="logout" title="Log out" aria-label="Log out">${ICONS.logout}</button>
      </div>
    </nav>
  `;

  mount.querySelector("#theme-toggle").addEventListener("click", () => {
    setTheme(getTheme() === "dark" ? "light" : "dark");
    renderNav(user, active);
  });
  mount.querySelector("#logout").addEventListener("click", () => {
    signOut();
    location.replace("index.html");
  });
}

export function mountFooter(mount) {
  mount.innerHTML = `
    <footer class="foot">
      <span><b>SCRS</b> — Student Course Registration System</span>
      <span class="serif-note">System Analysis &amp; Design · Fall 2026 · front end, mock data</span>
    </footer>
  `;
}

export function toast(message, kind = "") {
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}
