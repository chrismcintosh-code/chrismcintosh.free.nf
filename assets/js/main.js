// ===========================
// THEME TOGGLE
// ===========================

const themeButton =
document.getElementById("theme-toggle");

const root =
document.documentElement;

themeButton.addEventListener("click", () => {

    const current =
    root.getAttribute("data-theme");

    const next =
    current === "dark"
        ? "light"
        : "dark";

    root.setAttribute("data-theme", next);

    themeButton.innerHTML =
    next === "dark"
        ? "<i class='bx bx-moon'></i>"
        : "<i class='bx bx-sun'></i>";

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