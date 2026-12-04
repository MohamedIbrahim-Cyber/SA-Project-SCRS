// nav.js - the parts shared by every page: the top menu (nav bar), the
// footer at the bottom, and the little pop-up message (toast).
// The nav bar and footer design come from the templates you shared.

// Fills the <div id="nav"> of the page with the menu.
// "user" is the logged in user, "activePage" is the file name of the
// current page (so its link can be highlighted).
function showNav(user, activePage) {
  var links = "";
  if (user.role === "admin") {
    links = makeNavLink("admin.html", "Dashboard", activePage);
  } else {
    links = links + makeNavLink("catalog.html", "Catalog", activePage);
    links = links + makeNavLink("timetable.html", "Timetable", activePage);
    links = links + makeNavLink("profile.html", "Profile", activePage);
  }

  var home = "catalog.html";
  if (user.role === "admin") {
    home = "admin.html";
  }

  var html = "";
  html = html + '<nav class="nav">';
  html = html + '  <a class="nav-logo" href="' + home + '"><span class="dot"></span>SCRS</a>';
  html = html + '  <div class="nav-links">' + links + '</div>';
  html = html + '  <div class="nav-user">';
  html = html + '    <span class="avatar" title="' + user.name + '">' + getInitials(user.name) + '</span>';
  html = html + '    <button class="btn btn-quiet btn-sm" onclick="logout()">Log out</button>';
  html = html + '  </div>';
  html = html + '</nav>';

  document.getElementById("nav").innerHTML = html;
}

// Makes the HTML of one link in the menu.
function makeNavLink(file, label, activePage) {
  var cssClass = "";
  if (file === activePage) {
    cssClass = "active";
  }
  return '<a href="' + file + '" class="' + cssClass + '">' + label + '</a>';
}

// Called when the "Log out" button is clicked.
function logout() {
  signOut();
  location.href = "index.html";
}

// Fills the <div id="foot"> of the page with the footer.
function showFooter() {
  var html = "";
  html = html + '<footer class="foot">';
  html = html + '  <span><b>SCRS</b> - Student Course Registration System</span>';
  html = html + '  <span class="note">System Analysis &amp; Design - Fall 2026 - front end, mock data</span>';
  html = html + '</footer>';
  document.getElementById("foot").innerHTML = html;
}

// Shows a small message at the bottom of the screen for about 4 seconds.
// kind is "ok" (green border) or "err" (pink border).
function showToast(message, kind) {
  var box = document.createElement("div");
  box.className = "toast " + kind;
  box.textContent = message;
  document.body.appendChild(box);
  setTimeout(function () {
    box.remove();
  }, 4000);
}
