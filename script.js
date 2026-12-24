// Page interactions. The 3D scenes load last, so the page works without them.
import { gsap, ScrollTrigger } from "./vendor/gsap.min.js";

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

// Scroll and entrance animations. They only move things, so every word stays
// readable even if an animation never runs.
gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
  gsap.timeline({ defaults: { ease: "expo.out", duration: 1.1 } })
    .from("h1 span", { yPercent: 110, stagger: 0.12 })
    .from(".hero-text .lead", { y: 32 }, 0.25)
    .from(".hero-text .button", { y: 32, stagger: 0.08 }, 0.35)
    .from(".nav", { y: -90 }, 0.1);

  const reveal = (targets, vars, trigger = targets) =>
    gsap.from(targets, { duration: 1, ease: "power3.out", scrollTrigger: { trigger, start: "top 88%" }, ...vars });

  for (const heading of document.querySelectorAll("h2")) reveal(heading, { y: 44 });
  reveal(".portrait", { rotationY: -50, x: -60, transformPerspective: 1100, duration: 1.4 }, ".about");
  reveal(".about-text p", { x: 48, stagger: 0.1 }, ".about-text");
  reveal(".skill-list button", { scale: 0.5, stagger: 0.04, ease: "back.out(2)", duration: 0.6 }, ".skill-list");
  reveal(".contact-email", { yPercent: 40 });

  // The orange slab slides out from behind the photo while scrolling past.
  gsap.from(".slab", {
    x: 0, y: 0, ease: "none",
    scrollTrigger: { trigger: ".portrait", start: "top 80%", end: "bottom 60%", scrub: 0.6 },
  });

  // In each job a request rolls down the list of work and lights each row.
  for (const list of document.querySelectorAll(".job-work")) {
    reveal(list.querySelectorAll("li"), { x: 48, stagger: 0.07 }, list);
    const marble = list.querySelector(".job-marble");
    const rows = [...list.querySelectorAll("li")];
    const travel = () => list.offsetHeight - marble.offsetHeight;
    gsap.to(marble, {
      y: travel,
      rotation: () => (travel() / (Math.PI * marble.offsetWidth)) * 360,
      ease: "none",
      scrollTrigger: { trigger: list, start: "top 60%", end: "bottom 60%", scrub: 0.5, invalidateOnRefresh: true },
      onUpdate() {
        const y = Number(gsap.getProperty(marble, "y")) + marble.offsetHeight;
        list.style.setProperty("--rolled", `${y}px`);
        for (const row of rows) row.classList.toggle("is-done", y > row.offsetTop + 24);
      },
    });
  }
});

// Elements marked data-tilt lean towards the mouse.
gsap.matchMedia().add("(hover: hover) and (prefers-reduced-motion: no-preference)", () => {
  for (const element of document.querySelectorAll("[data-tilt]")) {
    const target = element.querySelector(".tilt");
    const turn = (axis) => gsap.quickTo(target, axis, { duration: 0.5, ease: "power3.out" });
    const turnX = turn("rotationX");
    const turnY = turn("rotationY");
    element.addEventListener("pointermove", (event) => {
      const box = element.getBoundingClientRect();
      turnY(((event.clientX - box.left) / box.width - 0.5) * 14);
      turnX((0.5 - (event.clientY - box.top) / box.height) * 14);
    });
    element.addEventListener("pointerleave", () => {
      turnX(0);
      turnY(0);
    });
  }
});

// Skills: the buttons and the 3D keys select the same skill.
const skillButtons = [...document.querySelectorAll("[data-skill]")];
const skillName = document.getElementById("skill-name");
const skillText = document.getElementById("skill-text");
let keyboard = null;

function selectSkill(id, press) {
  for (const button of skillButtons) {
    const active = button.dataset.skill === id;
    button.setAttribute("aria-pressed", String(active));
    if (active) {
      skillName.textContent = button.textContent;
      skillText.textContent = button.dataset.text;
    }
  }
  keyboard?.select(id, press);
}

for (const button of skillButtons) {
  button.addEventListener("click", () => selectSkill(button.dataset.skill));
}

async function startMarbleRun() {
  const stage = document.getElementById("run-stage");
  const status = document.getElementById("run-status");
  const { createMarbleRun } = await import("./scenes/marble-run.js");
  const labels = Object.fromEntries(
    [...stage.querySelectorAll("[data-gate]")].map((label) => [label.dataset.gate, label])
  );
  const run = createMarbleRun(stage, {
    labels,
    onResolved(count) {
      status.textContent = `${count} ${count === 1 ? "request" : "requests"} resolved`;
    },
  });
  document.getElementById("send-request").addEventListener("click", run.sendRequest);
  document.getElementById("run").classList.add("is-ready");
}

async function startKeyboard() {
  const stage = document.getElementById("keyboard-stage");
  const { createKeyboard } = await import("./scenes/keyboard.js");
  keyboard = createKeyboard(stage, {
    skills: skillButtons.map((button) => ({
      id: button.dataset.skill,
      logo: button.dataset.logo,
      wide: "wide" in button.dataset,
    })),
    onSelect: selectSkill,
  });
  const active = skillButtons.find((button) => button.getAttribute("aria-pressed") === "true");
  keyboard.select(active.dataset.skill, false);
}

// Without WebGL the empty stage is removed and the text layout takes over.
function removeStage(id) {
  return (error) => {
    console.warn("3D scene unavailable:", error);
    document.getElementById(id).remove();
    ScrollTrigger.refresh();
  };
}

startMarbleRun().catch(removeStage("run"));
new IntersectionObserver((entries, observer) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  observer.disconnect();
  startKeyboard().catch(removeStage("keyboard-stage"));
}, { rootMargin: "600px" }).observe(document.getElementById("skill"));

document.fonts.ready.then(() => ScrollTrigger.refresh());
