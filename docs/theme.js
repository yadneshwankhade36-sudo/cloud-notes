(function () {
  var stored = null;
  try { stored = localStorage.getItem("cn_theme"); } catch (e) {}
  var dark = stored
    ? stored === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);

  function update(btn) {
    btn.textContent = dark ? "☀️" : "🌙";
    btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    btn.setAttribute("title", dark ? "Light mode" : "Dark mode");
  }
  function setup() {
    document.querySelectorAll(".theme-btn").forEach(function (btn) {
      update(btn);
      btn.addEventListener("click", function () {
        dark = !dark;
        document.documentElement.classList.toggle("dark", dark);
        try { localStorage.setItem("cn_theme", dark ? "dark" : "light"); } catch (e) {}
        update(btn);
      });
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup);
  } else {
    setup();
  }
})();
