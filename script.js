// Page interactions. The 3D scenes load last, so the page works without them.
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

// Elements marked data-tilt lean towards the mouse.
if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
  document.addEventListener("pointermove", (event) => {
    const tilted = event.target.closest?.("[data-tilt]");
    for (const element of document.querySelectorAll("[data-tilt]")) {
      const target = element.querySelector(".tilt");
      if (element !== tilted) {
        target.style.removeProperty("--tilt-x");
        target.style.removeProperty("--tilt-y");
        continue;
      }
      const box = element.getBoundingClientRect();
      target.style.setProperty("--tilt-y", (event.clientX - box.left) / box.width - 0.5);
      target.style.setProperty("--tilt-x", 0.5 - (event.clientY - box.top) / box.height);
    }
  });
}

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
  };
}

startMarbleRun().catch(removeStage("run"));
new IntersectionObserver((entries, observer) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  observer.disconnect();
  startKeyboard().catch(removeStage("keyboard-stage"));
}, { rootMargin: "600px" }).observe(document.getElementById("skill"));
