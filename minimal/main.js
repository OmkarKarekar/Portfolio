// Page behaviour for the minimal design. The 3D layer loads on top of a page
// that already works without it.
import { gsap, ScrollTrigger } from "../vendor/gsap.min.js";

gsap.registerPlugin(ScrollTrigger);

const menuButton = document.getElementById("menu-button");
const menu = document.getElementById("menu");

function setMenu(open) {
  menu.classList.toggle("is-open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.textContent = open ? "Close" : "Menu";
}
menuButton.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
menu.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !menu.classList.contains("is-open")) return;
  setMenu(false);
  menuButton.focus();
});

const buttons = [...document.querySelectorAll("[data-skill]")];
const steps = [...document.querySelectorAll(".steps li")];
let scenes = null;

function showSkill(id) {
  for (const button of buttons) {
    const active = button.dataset.skill === id;
    button.setAttribute("aria-pressed", String(active));
    if (active) document.getElementById("skill-text").textContent = button.dataset.text;
  }
}
for (const button of buttons) {
  button.addEventListener("click", () => {
    showSkill(button.dataset.skill);
    scenes?.hopSkill(button.dataset.skill);
  });
}

gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
  gsap.from("h1 span", { yPercent: 105, duration: 1, stagger: 0.12, ease: "expo.out" });
  gsap.from(".hero-side", { y: 24, duration: 0.9, delay: 0.25, stagger: 0.1, ease: "power3.out" });
  for (const heading of document.querySelectorAll("h2")) {
    gsap.from(heading, { y: 18, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: heading, start: "top 95%" } });
  }
});

try {
  const { createScenes } = await import("./scenes.js");
  scenes = createScenes({
    layer: document.getElementById("world"),
    skills: buttons.map(({ dataset }) => ({ id: dataset.skill, logo: dataset.logo, wide: "wide" in dataset })),
    onSkill: showSkill,
    onStep: (current) => steps.forEach((step, i) => step.classList.toggle("is-current", i === Math.max(current, 0))),
  });
  document.getElementById("send-request").addEventListener("click", scenes.sendRequest);
} catch (error) {
  // Without WebGL the empty 3D spaces are removed and the text layout stays.
  console.warn("3D layer unavailable:", error);
  document.documentElement.classList.add("no-3d");
  ScrollTrigger.refresh();
}
