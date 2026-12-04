// auth.js — login & registration screen (use cases: Register Account, Login).
// Flip-card layout adapted from Mohamed's Sign-up template, re-skinned with
// his palette: the #fd105e panel slides across on toggle.

import { load, save, signIn, currentUser, applyTheme } from "../store.js";

applyTheme();
const state = load();

// Already signed in? Route by role.
const existing = currentUser(state);
if (existing) {
  location.replace(existing.role === "admin" ? "admin.html" : "catalog.html");
}

const card = document.getElementById("auth-card");
const loginMsg = document.getElementById("login-msg");
const registerMsg = document.getElementById("register-msg");

document.querySelectorAll("[data-flip]").forEach((btn) =>
  btn.addEventListener("click", () => {
    card.classList.toggle("flipped");
    loginMsg.textContent = "";
    registerMsg.textContent = "";
  })
);

function fail(el, text) {
  el.textContent = text;
  el.className = "banner banner-error";
  el.style.display = "flex";
}

function route(user) {
  signIn(user);
  location.replace(user.role === "admin" ? "admin.html" : "catalog.html");
}

document.getElementById("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  loginMsg.style.display = "none";
  const email = e.target.email.value.trim().toLowerCase();
  const password = e.target.password.value;
  const user = state.users.find(
    (u) => u.email.toLowerCase() === email && u.password === password
  );
  if (!user) {
    fail(loginMsg, "Wrong email or password. Try a demo account below.");
    return;
  }
  route(user);
});

document.getElementById("register-form").addEventListener("submit", (e) => {
  e.preventDefault();
  registerMsg.style.display = "none";
  const name = e.target.name.value.trim();
  const email = e.target.email.value.trim().toLowerCase();
  const password = e.target.password.value;

  if (!name || !email || !password) {
    fail(registerMsg, "Fill in your name, email and password.");
    return;
  }
  if (state.users.some((u) => u.email.toLowerCase() === email)) {
    fail(registerMsg, "That email is already registered. Log in instead.");
    return;
  }
  const user = {
    id: "u-" + Date.now(),
    role: "student",
    name,
    email,
    password,
    creditLimit: 18,
    programHours: 132,
  };
  state.users.push(user);
  save(state);
  route(user);
});
