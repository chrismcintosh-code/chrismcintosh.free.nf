// ===========================
// THEME TOGGLE
// ===========================

    document
      .querySelectorAll('.navbar-toggler[data-toggle="collapse"]')
      .forEach((button) => {
        const target = document.querySelector(button.getAttribute("data-target"));
        if (!target) return;

        button.addEventListener("click", () => {
          const expanded = button.getAttribute("aria-expanded") === "true";
          button.setAttribute("aria-expanded", String(!expanded));
          button.setAttribute("aria-label", expanded ? "Menu" : "Close menu");
          target.classList.toggle("show", !expanded);
        });
      });

    const themeButton = document.getElementById("theme-toggle");
    const themeIcon = document.getElementById("theme-icon");
    const root = document.documentElement;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    let isDark =
      root.getAttribute("data-theme") === "dark" ||
      (!root.hasAttribute("data-theme") && prefersDark);

    function updateThemeButton() {
      const nextMode = isDark ? "light" : "dark";
      const label = `Switch to ${nextMode} mode`;
      themeIcon.textContent = isDark ? "\u2600\uFE0E" : "\u263D";
      themeButton.setAttribute("aria-label", label);
      themeButton.setAttribute("title", label);
      themeButton.setAttribute("aria-pressed", String(isDark));
    }

    updateThemeButton();
    themeButton.addEventListener("click", () => {
      isDark = !isDark;
      root.setAttribute("data-theme", isDark ? "dark" : "light");
      updateThemeButton();
    });

// ===========================
// REVEAL ON SCROLL
// ===========================

const observer =
new IntersectionObserver(

(entries)=>{

    entries.forEach(entry=>{

        if(entry.isIntersecting){

            entry.target.classList.add("in-view");

        }

    });

},
{
    threshold:0.15
});

document
.querySelectorAll(".reveal")
.forEach(el=>observer.observe(el));