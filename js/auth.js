// auth.js - the login / sign-up page (index.html).
// The sliding pink panel (flip card) comes from your Sign-up template.

var state = loadState();

// If somebody is already logged in, skip this page.
var existingUser = getCurrentUser(state);
if (existingUser !== null) {
  goToHomePage(existingUser);
}

// Sends the user to the right first page for their role.
function goToHomePage(user) {
  if (user.role === "admin") {
    location.href = "admin.html";
  } else {
    location.href = "catalog.html";
  }
}

// Called by the two "Sign up" / "Log in" buttons on the pink panel.
// Adding or removing the CSS class "flipped" makes the panel slide.
function flipCard() {
  var card = document.getElementById("auth-card");
  if (card.className.indexOf("flipped") === -1) {
    card.className = "auth-card flipped";
  } else {
    card.className = "auth-card";
  }
  hideMessage("login-msg");
  hideMessage("register-msg");
}

function hideMessage(boxId) {
  document.getElementById(boxId).style.display = "none";
}

// Shows a red message under a form.
function showError(boxId, text) {
  var box = document.getElementById(boxId);
  box.textContent = text;
  box.className = "banner banner-error";
  box.style.display = "block";
}

// Called when the login form is submitted.
function handleLogin(event) {
  event.preventDefault(); // stop the browser from reloading the page

  var email = document.getElementById("login-email").value.trim().toLowerCase();
  var password = document.getElementById("login-password").value;

  // Look for a user with this email AND this password.
  var found = null;
  for (var i = 0; i < state.users.length; i++) {
    var u = state.users[i];
    if (u.email.toLowerCase() === email && u.password === password) {
      found = u;
    }
  }

  if (found === null) {
    showError("login-msg", "Wrong email or password. Try a demo account below.");
    return;
  }
  signIn(found);
  goToHomePage(found);
}

// Called when the sign-up form is submitted.
function handleRegister(event) {
  event.preventDefault();

  var name = document.getElementById("reg-name").value.trim();
  var email = document.getElementById("reg-email").value.trim().toLowerCase();
  var password = document.getElementById("reg-password").value;

  if (name === "" || email === "" || password === "") {
    showError("register-msg", "Fill in your name, email and password.");
    return;
  }

  // The email must not belong to someone else already.
  for (var i = 0; i < state.users.length; i++) {
    if (state.users[i].email.toLowerCase() === email) {
      showError("register-msg", "That email is already registered. Log in instead.");
      return;
    }
  }

  var newUser = {
    id: "u-" + Date.now(), // Date.now() is the current time as a number, so the id is unique
    role: "student",
    name: name,
    email: email,
    password: password,
    creditLimit: 18,
    programHours: 132
  };
  state.users.push(newUser);
  saveState(state);

  signIn(newUser);
  goToHomePage(newUser);
}
