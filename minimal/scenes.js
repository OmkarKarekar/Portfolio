// Fills the page's data-set elements with models and animates them with GSAP.
import { gsap, ScrollTrigger } from "../vendor/gsap.min.js";
import { createCharacter, STANDING_HEIGHT } from "./character.js";
import * as items from "./items.js";
import { add, group } from "./shapes.js";
import { createWorld } from "./world.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function createScenes({ layer, skills, onSkill }) {
  const world = createWorld(layer);
  const characters = [];
  const anchor = (name) => document.querySelector(`[data-set="${name}"]`);

  // Each item sits in a holder. Entrances and hops move the holder, idle
  // movement moves the item itself, so the two never fight.
  function place(set, item, position, rotation, { scale = 1, float = 0, play } = {}) {
    const holder = group(item);
    add(set.content, holder, position, rotation);
    holder.scale.setScalar(scale);
    holder.userData = { ...item.userData, scale, home: holder.position.clone(), play };
    set.items.push(holder);
    if (float && !calm) {
      gsap.to(item.position, { y: float, duration: 1.8 + Math.random(), yoyo: true, repeat: -1, ease: "sine.inOut", delay: -Math.random() * 3 });
      gsap.to(item.rotation, { z: 0.09, y: 0.16, duration: 2.6 + Math.random(), yoyo: true, repeat: -1, ease: "sine.inOut", delay: -Math.random() * 4 });
    }
    return holder;
  }

  function enter(set, { from = {}, stagger = 0.06, ease = "back.out(1.8)", duration = 0.8, start = "top 80%" } = {}) {
    if (calm) return;
    const timeline = gsap.timeline({
      scrollTrigger: { trigger: set.anchor, start, once: true },
    });
    set.items.forEach((holder, i) => {
      const s = holder.userData.scale;
      timeline.fromTo(holder.scale, { x: 0, y: 0, z: 0 }, { x: s, y: s, z: s, duration, ease }, i * stagger);
      if (from.y) timeline.from(holder.position, { y: holder.position.y + from.y, duration, ease: from.ease ?? ease }, i * stagger);
    });
  }

  function hop(holder) {
    if (gsap.isTweening(holder.position)) return;
    const { home, play } = holder.userData;
    play?.(holder);
    if (calm) return;
    gsap.timeline()
      .to(holder.position, { y: home.y + 0.35, duration: 0.22, ease: "power2.out" })
      .to(holder.position, { y: home.y, duration: 0.55, ease: "bounce.out" });
  }

  const spin = (object, axis, turns = 1) =>
    gsap.to(object.rotation, { [axis]: `+=${Math.PI * 2 * turns}`, duration: calm ? 0 : 0.9, ease: "power2.inOut" });

  // Characters
  function addCharacter(set, position, rotation, scale = 1) {
    const person = createCharacter();
    const holder = place(set, person.root, position, rotation, { scale, play: () => wave(person) });
    person.root.position.y = 0;
    characters.push({ person, holder });
    if (!calm) {
      gsap.to(person.torso.scale, { y: 1.018, duration: 1.7, yoyo: true, repeat: -1, ease: "sine.inOut" });
      gsap.timeline({ repeat: -1, repeatDelay: 3.1, delay: Math.random() * 2 })
        .to(person.eyes.map((eye) => eye.scale), { y: 0.08, duration: 0.07, yoyo: true, repeat: 1 });
    }
    return person;
  }

  function pose(person, { left, right, legs }) {
    for (const [arm, angles] of [[person.armLeft, left], [person.armRight, right]]) {
      if (!angles) continue;
      arm.shoulder.rotation.set(...angles[0]);
      arm.elbow.rotation.set(...angles[1]);
    }
    legs?.forEach(([hip, knee], i) => {
      person.legs[i].hip.rotation.x = hip;
      person.legs[i].knee.rotation.x = knee;
    });
  }

  function wave(person) {
    const { shoulder, elbow } = person.armRight;
    if (calm || gsap.isTweening(shoulder.rotation)) return;
    const rest = { shoulder: shoulder.rotation.clone(), elbow: elbow.rotation.clone() };
    gsap.timeline()
      .to(shoulder.rotation, { x: 0, y: 0, z: -2.3, duration: 0.45, ease: "back.out(1.4)" })
      .to(elbow.rotation, { x: 0, y: 0, z: -0.7, duration: 0.3 }, "<")
      .to(elbow.rotation, { z: 0.15, duration: 0.24, yoyo: true, repeat: 5, ease: "sine.inOut" })
      .to(shoulder.rotation, { x: rest.shoulder.x, y: rest.shoulder.y, z: rest.shoulder.z, duration: 0.5, ease: "power2.inOut" })
      .to(elbow.rotation, { x: rest.elbow.x, y: rest.elbow.y, z: rest.elbow.z, duration: 0.5, ease: "power2.inOut" }, "<");
  }

  function type(person) {
    if (calm) return;
    [person.armLeft, person.armRight].forEach(({ hand }, i) =>
      gsap.to(hand.rotation, { x: -0.35, duration: 0.13 + i * 0.03, yoyo: true, repeat: -1, ease: "sine.inOut" }));
  }

  // Hero: Omkar at his desk with things floating around
  {
    const set = world.addSet(anchor("hero"), [7.2, 5.7], 0.2);
    const y = -2.25;
    const base = items.plinth(2.55);
    add(set.content, base, [0, y, 0.5]);
    add(set.content, items.desk(), [0, y, 0]);
    const omkar = addCharacter(set, [0, y + 0.95, 0], [0, 0, 0]);
    pose(omkar, {
      left: [[-0.62, 0, 0.12], [-0.95, 0, -0.35]],
      right: [[-0.62, 0, -0.12], [-0.95, 0, 0.35]],
      legs: [[-1.5, 1.5], [-1.5, 1.5]],
    });
    type(omkar);
    const top = y + 1.12;
    place(set, items.laptop(), [0, top + 0.03, 1.12], [0, 0, 0], { scale: 0.8 });
    place(set, items.mug(), [0.86, top, 1.25], [0, -0.5, 0], { scale: 0.8 });
    place(set, items.popcorn(), [-1.0, top, 1.2], [], { scale: 0.68 });
    place(set, items.lamp(), [1.42, top, 0.85], [0, Math.PI, 0], { scale: 1.0 });
    place(set, items.plant(), [-1.75, y, -0.45], [], { scale: 1.45, play: (holder) => spin(holder, "y") });

    const floating = (item, position, rotation, scale, play) =>
      place(set, item, position, rotation, { scale, float: 0.16, play });
    const bubble = items.chatBubble();
    floating(bubble, [1.75, 1.55, 0.2], [0, -0.25, 0], 0.95, () =>
      gsap.fromTo(bubble.userData.dots.map((dot) => dot.position), { y: 0.02 }, { y: 0.14, duration: 0.18, stagger: 0.1, yoyo: true, repeat: 3 }));
    const gears = items.gears();
    floating(gears, [-2.45, 1.15, -0.4], [0.1, 0.4, 0], 0.8, () =>
      gears.userData.wheels.forEach(([wheel, speed]) => spin(wheel, "z", speed)));
    floating(items.camera(), [2.85, 0.1, 0.3], [0.15, -0.5, -0.12], 0.78, (h) => spin(h, "y"));
    floating(items.headphones(), [-3.0, -0.55, 0.4], [0.2, 0.5, 0.2], 0.85, (h) => spin(h, "y"));
    floating(items.cursorArrow(), [-1.2, 1.4, 0.3], [0.1, 0.3, 0.1], 0.72, (h) => spin(h, "y"));
    floating(items.phone(), [3.05, -1.45, 0.4], [0.05, -0.45, -0.18], 0.85, (h) => spin(h, "y"));

    if (!calm) {
      gears.userData.wheels.forEach(([wheel, speed]) =>
        gsap.to(wheel.children[0].rotation, { z: speed * Math.PI * 2, duration: 14, repeat: -1, ease: "none" }));
      gsap.from(base.scale, { x: 0, z: 0, duration: 0.9, ease: "expo.out" });
      enter(set, { start: "top bottom", stagger: 0.07 });
      gsap.delayedCall(1.3, () => wave(omkar));
      gsap.to(set.content.rotation, {
        y: 0.5,
        ease: "none",
        scrollTrigger: { trigger: set.anchor, start: "center center", end: "bottom top", scrub: 0.6 },
      });
    }
  }

  // About: a photo print and the camera
  {
    const set = world.addSet(anchor("about"), [4.7, 4.6], 0);
    place(set, items.photo("../img/Profile.jpeg"), [-0.25, 0.25, 0], [0, 0.22, 0.05], { scale: 1.28, float: 0.08 });
    place(set, items.camera(), [1.35, -1.55, 1.1], [0.2, -0.45, -0.08], { scale: 1.12, float: 0.1, play: (h) => spin(h, "y") });
    enter(set);
  }

  // Skills: falling blocks, with Omkar beside them
  const blocks = new Map();
  {
    const set = world.addSet(anchor("skills"), [6, 4.5], 0.16);
    const y = -1.75;
    add(set.content, items.plinth(2.85), [0, y, -0.1]);
    const omkar = addCharacter(set, [-1.72, y + STANDING_HEIGHT * 0.98, 0.25], [0, 0.3, 0], 0.98);
    pose(omkar, { left: [[-0.5, 0, 1.15], [-0.3, 0, 0.25]], right: [[0, 0, -0.16], [-0.25, 0, 0]] });
    const rows = [4, 3, 2];
    let row = 0;
    let column = 0;
    for (const skill of skills) {
      const position = skill.wide
        ? [0.72, y + 0.41, 0]
        : [0.72 + (column - (rows[row] - 1) / 2) * 0.88, y + 0.41 + (row + 1) * 0.83, 0];
      const angle = skill.wide ? 0 : Math.sin(row * 5 + column * 3) * 0.13;
      const holder = place(set, items.skillBlock(skill), position, [0, angle, 0], {
        play: (h) => {
          onSkill(skill.id);
          if (!skill.wide) spin(h.children[0], "y");
        },
      });
      blocks.set(skill.id, holder);
      if (!skill.wide && (column += 1) === rows[row]) {
        row += 1;
        column = 0;
      }
    }
    // The wide block is listed last but has to land first.
    const wide = set.items.pop();
    set.items.splice(1, 0, wide);
    enter(set, { from: { y: 4, ease: "bounce.out" }, duration: 0.9, stagger: 0.09, ease: "power2.out", start: "top 65%" });
  }

  // Experience: one object for each kind of work
  const work = {
    catalog: () => [items.shoppingBag()],
    itsm: () => {
      const bell = items.bell();
      return [bell, () => gsap.fromTo(bell.rotation, { z: 0.4 }, { z: 0, duration: 1.4, ease: "elastic.out(1.4, 0.18)" })];
    },
    automation: () => {
      const gears = items.gears();
      return [gears, () => gears.userData.wheels.forEach(([wheel, speed]) => spin(wheel, "z", speed))];
    },
    data: () => {
      const database = items.database();
      return [database, () => gsap.to(database.userData.disks.map((d) => d.rotation), { y: `+=${Math.PI * 2}`, duration: 0.9, stagger: 0.12, ease: "power2.inOut" })];
    },
    migration: () => {
      const truck = items.truck();
      return [truck, () => {
        gsap.timeline()
          .to(truck.position, { x: 0.35, duration: 0.45, ease: "power2.in" })
          .to(truck.position, { x: 0, duration: 0.7, ease: "power2.inOut" });
        truck.userData.wheels.forEach((wheel) => gsap.fromTo(wheel.rotation, { z: 0 }, { z: -Math.PI * 2, duration: 1.1, ease: "power1.inOut" }));
      }];
    },
    delivery: () => {
      const clipboard = items.clipboard();
      return [clipboard, () => gsap.from(clipboard.userData.checks.map((c) => c.scale), { x: 0, y: 0, z: 0, duration: 0.4, stagger: 0.18, ease: "back.out(3)" })];
    },
  };
  for (const [name, create] of Object.entries(work)) {
    const set = world.addSet(anchor(name), [2.3, 2], 0.3);
    const [item, play] = create();
    const holder = place(set, item, [0, 0, 0], [0, -0.45, 0], { play: calm ? undefined : play });
    enter(set, { start: "top 88%" });
    if (!calm) {
      gsap.fromTo(holder.rotation, { y: -0.95 }, {
        y: 0.1, ease: "none",
        scrollTrigger: { trigger: set.anchor, start: "top bottom", end: "bottom top", scrub: 0.5 },
      });
      if (play) ScrollTrigger.create({ trigger: set.anchor, start: "top 60%", once: true, onEnter: play });
    }
  }

  // Projects and blog
  {
    const set = world.addSet(anchor("projects"), [3.6, 2], 0.22);
    place(set, items.barrier(), [-0.45, -0.75, 0], [0, 0.3, 0], { scale: 1.15 });
    place(set, items.cone(), [1.05, -0.75, 0.55], [0, 0, 0], { scale: 0.95, play: (h) => spin(h, "y") });
    enter(set, { stagger: 0.15 });
  }
  {
    const set = world.addSet(anchor("blog"), [3.4, 2.2], 0.75);
    place(set, items.openBook(), [0, -0.2, 0], [0, -0.25, 0], { scale: 1.2 });
    place(set, items.pencil(), [0.72, 0.42, 0.25], [-0.55, 0, -0.55], { scale: 0.95, float: 0.08, play: (h) => spin(h.children[0], "y") });
    enter(set, { stagger: 0.15 });
  }

  // Contact: Omkar waves goodbye
  {
    const set = world.addSet(anchor("contact"), [5.4, 4.3], 0.14);
    const y = -1.75;
    add(set.content, items.plinth(1.5), [0, y, 0]);
    const omkar = addCharacter(set, [0, y + STANDING_HEIGHT, 0], [0, -0.12, 0]);
    pose(omkar, { left: [[-0.55, 0, 0.35], [-1.25, 0, -0.2]] });
    place(set, items.envelope(), [1.72, 0.05, 0.5], [0.05, -0.4, -0.1], { scale: 0.85, float: 0.14, play: (h) => spin(h, "y") });
    const plane = items.paperPlane();
    place(set, plane, [-1.75, 0.95, 0.3], [0.5, 0.35, 0.3], {
      scale: 1.0, float: 0.18,
      play: calm ? undefined : () => gsap.timeline()
        .to(plane.position, { x: 6, duration: 0.7, ease: "power2.in" })
        .set(plane.position, { x: -5 })
        .to(plane.position, { x: 0, duration: 0.9, ease: "power3.out" }),
    });
    enter(set, { stagger: 0.12 });
    if (!calm) ScrollTrigger.create({ trigger: set.anchor, start: "top 45%", onEnter: () => wave(omkar), onEnterBack: () => wave(omkar) });
  }

  // Characters look at the pointer; items hop when clicked
  const pointer = { x: innerWidth / 2, y: innerHeight * 0.6, moved: false };
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    Object.assign(pointer, { x: event.clientX, y: event.clientY, moved: true });
  });
  addEventListener("click", (event) => {
    if (event.target.closest("a, button")) return;
    const holder = world.pick(event.clientX, event.clientY);
    if (holder) hop(holder);
  });

  const gaze = characters.map(() => ({ x: 0, y: 0 }));
  let hovered = null;
  gsap.ticker.add(() => {
    if (pointer.moved) {
      pointer.moved = false;
      hovered = world.pick(pointer.x, pointer.y);
      document.documentElement.classList.toggle("on-item", Boolean(hovered));
    }
    characters.forEach(({ person }, i) => {
      if (!calm) {
        const [x, y] = world.screenPosition(person.head);
        gaze[i].x += ((pointer.x - x) / 900 - gaze[i].x) * 0.1;
        gaze[i].y += ((pointer.y - y) / 1100 - gaze[i].y) * 0.1;
      }
      person.look(gaze[i].x, gaze[i].y);
    });
    world.render();
  });

  document.fonts.ready.then(() => {
    world.remeasure();
    ScrollTrigger.refresh();
  });

  return { hopSkill: (id) => hop(blocks.get(id)) };
}
