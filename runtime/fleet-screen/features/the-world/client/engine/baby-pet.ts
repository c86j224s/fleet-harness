import type { WorldPetSpecies } from "@fleet-console/protocol/features/the-world/shared/world-state-contract";
import { Box3, BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from "three";
import { createFur, type CoatArea } from "./baby-pet-fur.js";

const coat = {
  mochi: 0xfffbff, sprout: 0x84e3a4, flame: 0xff9555, cloud: 0xfaf6ff, chestnut: 0xde884b, star: 0xe0f6ff,
  panda: 0xfffcf2, cat: 0xfffaf3, hedgehog: 0xffdfa9,
};
const charcoal = 0x383347;
const ginger = 0xf39848;
const cocoa = 0x9b5640;
const cream = 0xffebca;
const pink = 0xff8da9;
const wool = 0xf5f2ff;
const peach = 0xffdabd;
const ink = 0x372237;
const sides = [-1, 1];

// Bake the soft pastel light into each facet so the same rig also works in an unlit preview.
// All shapes attached to a single joint share a draw call.
function sculpt(species: WorldPetSpecies, egg: boolean) {
  const grow = egg ? null : createFur({
    mochi: 1, sprout: 0.76, flame: 1.08, cloud: 1.16, chestnut: 1.05, star: 0.62,
    panda: 1.08, cat: 0.92, hedgehog: 0.72,
  }[species]);
  const material = new MeshBasicMaterial({ vertexColors: true });
  const batches = new Map<Group, { positions: number[]; colors: number[] }>();
  const sphere = new SphereGeometry(1, 12, 8).toNonIndexed();
  const points = sphere.getAttribute("position");
  const point = new Vector3();
  const shade = new Color();
  const lavender = new Color(0x8874b8);
  const light = new Color(0xfffaed);

  function oval(parent: Group, color: number, x: number, y: number, z: number,
    width: number, height: number, depth: number, tilt = 0, taper = 0, area?: CoatArea, pitch = 0) {
    let batch = batches.get(parent);
    if (!batch) {
      batch = { positions: [], colors: [] };
      batches.set(parent, batch);
    }
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    const rise = Math.cos(pitch);
    const run = Math.sin(pitch);
    for (let i = 0; i < points.count; i += 3) {
      for (let j = i; j < i + 3; j++) {
        point.fromBufferAttribute(points, j);
        const radius = 1 - taper * point.y;
        const px = point.x * radius * width;
        const py = point.y * height;
        const up = px * sin + py * cos;
        const forward = point.z * radius * depth;
        batch.positions.push(x + px * cos - py * sin, y + up * rise - forward * run, z + up * run + forward * rise);
        // Interpolate the baked light across the cheeks under the down.
        const brightness = color === ink || color === 0x170f24
          ? 0.15 : point.y * 0.8 - point.x * 0.35 + Math.abs(point.z) * 0.32;
        shade.setHex(color);
        if (brightness < 0.15) shade.multiplyScalar(0.9 + brightness * 0.53).lerp(lavender, (0.15 - brightness) * 0.12);
        else shade.lerp(light, (brightness - 0.15) * 0.52);
        batch.colors.push(shade.r, shade.g, shade.b);
      }
      if (area) grow?.(batch, area, z, depth);
    }
  }

  function finish() {
    sphere.dispose();
    const geometries: BufferGeometry[] = [];
    for (const [parent, batch] of batches) {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(batch.positions, 3));
      geometry.setAttribute("color", new Float32BufferAttribute(batch.colors, 3));
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = true;
      parent.add(mesh);
      geometries.push(geometry);
    }
    batches.clear();
    return () => {
      for (const geometry of geometries) geometry.dispose();
      material.dispose();
    };
  }
  return { oval, finish };
}

function joint(parent: Group, x: number, y: number, z: number) {
  const group = new Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

type Oval = ReturnType<typeof sculpt>["oval"];

function acorn(oval: Oval, parent: Group, y: number, z: number) {
  oval(parent, 0xffbd58, 0, y, z, 9, 11, 7, 0, -0.22);
  oval(parent, 0x874022, 0, y + 6, z, 11, 5, 8);
  oval(parent, 0x753927, 1, y + 11, z, 1.8, 4, 2, -0.38);
  oval(parent, 0xffecab, -4, y, z + 6, 1.6, 2.6, 1, -0.24);
}

function starfish(oval: Oval, parent: Group, x: number, y: number, z: number, size: number) {
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 0.4 - 0.18;
    oval(parent, 0xffbc35, x - Math.sin(angle) * size * 0.45, y + Math.cos(angle) * size * 0.45,
      z, size * 0.29, size * 0.61, size * 0.28, angle, 0.46);
  }
  oval(parent, 0xffe881, x, y, z + size * 0.19, size * 0.33, size * 0.33, size * 0.2);
}

// Keep the catchlights on the same joint as the eyes throughout a blink.
function roundFace(oval: Oval, head: Group, species: "star" | "chestnut" | "panda" | "hedgehog") {
  const seal = species === "star";
  const panda = species === "panda";
  const fur = coat[species];
  const eyes = joint(head, 0, -2, panda ? 4 : 0);
  oval(head, fur, 0, 0, 0, 42, 32, 36, 0, 0.12, "face");
  if (!seal && !panda) oval(head, cream, 0, -16, 24, 24, 11, 10);
  for (const side of sides) {
    const x = side * 18;
    if (!seal && !panda) oval(head, cream, side * 19, -14, 21, 21, 12, 13, side * 0.2);
    if (panda) oval(head, charcoal, side * 20, -3, 27, 12, 15, 9, -side * 0.55);
    oval(eyes, 0x170f24, x, 0, 32, 5.7, 6.7, 4);
    oval(eyes, 0xffffff, x - 1.5, 2, 35.6, 2, 2, 1);
    oval(eyes, 0xffeaff, x + 1.8, -2.5, 35.5, 0.95, 0.95, 0.7);
    oval(head, pink, side * 28, -11, seal ? 26 : panda ? 34 : 32, 7, 4, 4);
    oval(head, seal ? 0xffffff : cream, side * 5, -11, 34, 10, 7, 6);
    oval(head, ink, side * 1.6, -12, 40, 2.2, 1, 1, -side * 0.54);
    oval(head, ink, side * 4.6, -12, 40, 2.2, 1, 1, side * 0.54);
    if (seal) {
      oval(head, 0x617da2, side * 15, -10, 37, 6, 0.75, 0.8, side * 0.16);
      oval(head, 0x617da2, side * 15, -14, 37, 5, 0.75, 0.8, -side * 0.25);
    }
  }
  oval(head, ink, 0, -8, 40, seal ? 4.5 : 3.5, 2.8, 2, 0, -0.28);
  oval(head, 0xffdfe8, -1, -7, 41.8, 1, 0.6, 0.5);
  return eyes;
}

function squirrelRig(oval: Oval, pose: Group, head: Group, tail: Group) {
  const fur = coat.chestnut;
  const eyes = roundFace(oval, head, "chestnut");
  oval(pose, fur, 0, 27, -5, 26, 26, 25, 0, 0.15, "body");
  oval(pose, cream, 0, 23, 11, 21, 21, 15);
  // A swept plume curls back over one shoulder, visible even straight on.
  oval(tail, 0xb65a32, 23, 3, -12, 33, 15, 16, 0.29, 0, "tail");
  oval(tail, 0xbe6035, 43, 29, -16, 21, 34, 20, -0.17, -0.15, "tail");
  oval(tail, fur, 35, 52, -15, 27, 21, 20, -0.27, 0, "tail");
  oval(tail, cream, 23, 48, -13, 15, 18, 17, -0.42, -0.22, "tail");
  // Follow the forehead curvature with three short tapered markings.
  const stripes = joint(head, 0, 22, 24);
  stripes.rotation.x = -0.8;
  oval(stripes, 0x8f452c, 0, 0, 0, 4, 13, 2.5, 0, -0.34);
  const hug = joint(pose, 0, 19, 28);
  acorn(oval, hug, 0, 2);
  for (const side of sides) {
    oval(head, 0x99482c, side * 26, 24, 0, 12, 14, 8, -side * 0.42, 0, "ear");
    oval(head, 0xffb695, side * 27, 25, 5, 8, 9, 4, -side * 0.42);
    oval(stripes, 0x93452a, side * 10, 0, -1.4, 3, 10, 2.5, -side * 0.22, -0.31);
    oval(pose, 0xb55c35, side * 17, 8, 1, 11, 8, 16);
    oval(hug, fur, side * 15, 0, -7, 9, 8, 12, side * 0.4);
    oval(hug, cream, side * 10, 0, 4, 6, 6, 6);
  }
  return (time: number, speed: number, joy: number, _curl: number, pat: number, wave: number, gait: number) => {
    const beat = Math.sin(gait);
    const spring = Math.max(0, beat) * speed + joy * Math.abs(Math.sin(time * 6));
    const sway = Math.sin(time * 3);
    pose.position.y = 10 * spring + 18 * Math.abs(pose.rotation.z);
    head.position.y = 57 + sway + 2 * spring;
    head.rotation.x = -0.09 - spring * 0.12 - joy * 0.17;
    head.rotation.z = (0.06 + joy * 0.24) * sway;
    tail.rotation.z = 0.11 * sway + speed * 0.13 * beat + joy * 0.22;
    tail.rotation.y = (0.12 + joy * 0.3) * Math.sin(time * 5);
    // Draw the acorn to the chin and give it two little squeezes.
    hug.position.y = 19 + 1.5 * sway + 5 * joy + 2 * spring + pat * (9 + 3 * wave);
    hug.rotation.z = pat * wave * 0.23;
    head.rotation.x += pat * 0.26;
    tail.rotation.z += pat * 0.42;
    eyes.scale.y = 1 - 0.94 * Math.max(0, Math.cos(time * 1.8 + 2)) ** 120;
  };
}

function sealRig(oval: Oval, pose: Group, head: Group, tail: Group) {
  const eyes = roundFace(oval, head, "star");
  const blue = 0x87c7ec;
  starfish(oval, head, -23, 21, 21, 11);
  oval(pose, coat.star, 0, 21, -10, 31, 21, 43, 0, 0, "body");
  tail.position.set(0, 17, -43);
  const fins = sides.map(side => {
    oval(tail, blue, side * 9, 6, -12, 10, 7, 19, side * 0.35);
    oval(pose, blue, side * 21, 34, -26, 6, 4, 7);
    oval(pose, blue, side * 13, 36, -35, 4, 3, 4);
    const fin = joint(pose, side * 23, 14, 6);
    oval(fin, blue, side * 11, 0, 6, 18, 6, 11, 0, 0, "ear");
    return fin;
  });
  return (time: number, speed: number, joy: number, _curl: number, pat: number, wave: number, gait: number) => {
    const paddle = Math.sin(gait) * speed + Math.sin(time * 8) * (1 - speed);
    const roll = Math.sin(time * 3.5);
    pose.rotation.z = roll * (0.025 + 0.11 * speed + 0.21 * joy);
    pose.position.y = 2 * speed * (1 + paddle) + 6 * Math.abs(pose.rotation.z);
    head.position.y = 43 + 1.5 * roll + 3 * speed * paddle + 7 * joy;
    head.rotation.x = -0.16 + speed * 0.11 * paddle - 0.28 * joy;
    head.rotation.z = roll * (0.06 + joy * 0.12);
    tail.rotation.x = 0.16 + 0.15 * roll + speed * 0.32 * paddle + 0.42 * joy;
    fins.forEach((fin, i) => {
      const side = i ? 1 : -1;
      fin.rotation.y = speed * paddle * 0.53 - side * pat * 0.72;
      fin.rotation.z = side * (-0.22 + joy * (0.92 + 0.46 * paddle)) - pose.rotation.z * 2
        + side * pat * (1.18 + 0.65 * wave);
    });
    eyes.scale.y = 1 - 0.94 * Math.max(0, Math.cos(time * 1.55 + 1)) ** 100;
  };
}

function bamboo(oval: Oval, parent: Group, x: number, y: number, z: number) {
  oval(parent, 0x609c51, x, y, z, 1.7, 13, 2, -0.3);
  oval(parent, 0x83c956, x - 5, y + 5, z, 4, 11, 3, 0.85, 0.52);
  oval(parent, 0xaad955, x + 8, y + 1, z, 4, 10, 3, -1.02, 0.52);
}

function pandaRig(oval: Oval, pose: Group, head: Group, tail: Group) {
  const eyes = roundFace(oval, head, "panda");
  oval(pose, charcoal, 0, 35, -3, 32, 19, 29, 0, 0, "body");
  oval(pose, coat.panda, 0, 24, 0, 31, 23, 31, 0, 0.18, "body");
  oval(tail, coat.panda, 0, 0, -8, 10, 10, 10, 0, 0, "tail");
  bamboo(oval, head, 28, 26, 14);
  const limbs = sides.map(side => {
    oval(head, charcoal, side * 29, 24, 0, 14, 14, 10, 0, 0, "ear");
    oval(head, 0x795f75, side * 30, 25, 7, 8, 8, 4);
    const arm = joint(pose, side * 26, 35, 7);
    oval(arm, charcoal, side * 4, -11, 4, 10, 18, 12, side * 0.24, 0, "ear");
    const foot = joint(pose, side * 17, 10, 5);
    oval(foot, charcoal, 0, 0, 0, 14, 10, 18);
    oval(foot, peach, 0, -1, 17, 6, 4, 2);
    return { side, arm, foot };
  });
  return (time: number, speed: number, joy: number, _curl: number, pat: number, wave: number, gait: number) => {
    const step = Math.sin(gait) * speed + Math.sin(time * 7) * (1 - speed);
    const rock = step * speed + pat * wave * 0.85;
    const stride = Math.cos(gait) * speed;
    const sway = Math.sin(time * 3);
    pose.rotation.z = 0.16 * rock + 0.07 * joy * sway;
    pose.position.y = 17 * Math.abs(pose.rotation.z) + 4 * joy * Math.abs(step);
    head.position.y = 60 + sway + 2 * Math.abs(rock);
    head.rotation.z = -0.07 * rock + 0.14 * joy * sway;
    head.rotation.x = -0.1 - 0.18 * joy;
    tail.rotation.y = 0.35 * rock;
    for (const { side, arm, foot } of limbs) {
      arm.rotation.x = side * 0.45 * stride - pat * 1.2;
      arm.rotation.z = side * (joy * (1.32 + 0.32 * step) + pat * (1.75 + side * wave * 0.85));
      foot.position.y = 10 + 4 * Math.max(0, side * rock);
      foot.position.z = 5 + side * 9 * stride;
    }
    eyes.scale.y = 1 - 0.94 * Math.max(0, Math.cos(time * 1.7 + 1)) ** 100;
  };
}

function hedgehogRig(oval: Oval, pose: Group, head: Group) {
  const eyes = roundFace(oval, head, "hedgehog");
  oval(head, cream, 0, -11, 37, 11, 9, 11);
  oval(head, ink, 0, -9, 47, 6, 5, 4);
  oval(head, 0xffffff, -2, -7, 50, 1.5, 1.2, 1);
  const shell = joint(pose, 0, 40, -7);
  const front = joint(shell, 0, 0, 0);
  oval(shell, cocoa, 0, 0, 0, 36, 36, 36);
  // Stagger the rings and fold the forward-facing quills under the chin when open.
  for (let ring = -3; ring <= 3; ring++) {
    const latitude = ring * Math.PI / 7;
    const radius = Math.cos(latitude);
    const count = Math.round(16 * radius);
    for (let i = 0; i < count; i++) {
      const angle = (i + (ring % 2) * 0.5) * 2 * Math.PI / count;
      const x = Math.sin(angle) * radius;
      const y = Math.sin(latitude);
      const z = Math.cos(angle) * radius;
      const color = (i + ring) % 3 === 0 ? 0xffcf87 : (i + ring) % 2 ? 0xd68951 : 0xb96943;
      oval(z > 0.45 ? front : shell, color, 35 * x, 35 * y, 35 * z,
        7, 10, 7, -Math.asin(x), 0.66, undefined, Math.atan2(z, y));
    }
  }
  const feet = joint(pose, 0, 8, 0);
  for (const side of sides) {
    oval(head, cocoa, side * 31, 19, 3, 10, 11, 8, -side * 0.3, 0, "ear");
    oval(head, peach, side * 32, 20, 9, 6, 7, 4);
    for (const z of [-19, 15]) oval(feet, peach, side * 15, 0, z, 9, 8, 12);
  }
  return (time: number, speed: number, joy: number, curl: number, _pat: number, _wave: number, gait: number) => {
    const tuck = Math.min(1, Math.max(0, curl));
    const open = 1 - tuck;
    const step = Math.sin(gait) * speed * open;
    const sway = Math.sin(time * 3);
    pose.rotation.z = 0.08 * step + 0.12 * joy * sway;
    pose.position.y = 16 * Math.abs(pose.rotation.z);
    shell.position.y = 45 - 5 * open;
    shell.scale.y = 1 - 0.12 * open;
    shell.rotation.x = 0.4 * tuck;
    front.scale.setScalar(0.65 + 0.35 * tuck);
    feet.position.set(0, 8 + 35 * tuck, -7 * tuck);
    feet.scale.setScalar(1 - 0.35 * tuck);
    feet.rotation.y = step * 0.32;
    head.scale.setScalar(0.8 - 0.44 * tuck);
    head.position.set(0, 40 + (sway + 5 * joy) * open - 10 * Math.sin(tuck * Math.PI), -7 + 35 * open);
    head.rotation.x = -0.16 - 0.2 * joy + 1.2 * tuck;
    head.rotation.z = 0.15 * joy * sway;
    eyes.scale.y = 1 - 0.94 * Math.max(tuck, Math.max(0, Math.cos(time * 2 + 1)) ** 100);
  };
}

export function createBabyPet(species: WorldPetSpecies, egg = false) {
  const root = new Group();
  const model = joint(root, 0, 0, 0);
  const pose = joint(model, 0, 0, 0);
  const { oval, finish } = sculpt(species, egg);
  const fur = coat[species];
  const sheep = species === "cloud";
  const fox = species === "flame";
  const dino = species === "sprout";
  const cat = species === "cat";
  const bunny = species === "mochi";
  const head = egg ? pose : joint(pose, 0, 51, 18);
  const crown = joint(head, 0, egg ? 77 : 26, 0);
  const ears: Group[] = [];
  const paws: Group[] = [];
  const tail = joint(pose, 0, 21, -24);
  const tip = cat && !egg ? joint(tail, 44, 19, -15) : null;
  const blaze = fox ? joint(egg ? pose : tail, egg ? 0 : 48, egg ? 32 : 19, egg ? 32 : -25) : null;

  const custom = egg ? null : species === "chestnut" ? squirrelRig(oval, pose, head, tail)
    : species === "star" ? sealRig(oval, pose, head, tail)
    : species === "panda" ? pandaRig(oval, pose, head, tail)
    : species === "hedgehog" ? hedgehogRig(oval, pose, head) : null;

  if (bunny) {
    for (const side of sides) {
      const ear = joint(crown, side * 13, 0, 0);
      ears.push(ear);
      if (egg) ear.scale.setScalar(0.62);
      oval(ear, fur, 0, 10, 0, 10, 21, 7, 0, 0, "ear");
      oval(ear, pink, 0, 10, 4.6, 5.8, 16, 3);
    }
  } else if (dino) {
    oval(crown, 0x459543, 0, 7, 0, 1.9, 10, 2, 0.11);
    for (const side of sides) {
      oval(crown, 0xabe534, side * 10, 18, 0, 5, 12, 5, -side * 0.98, 0.48);
    }
  } else if (sheep) {
    for (const side of sides) oval(crown, wool, side * (egg ? 10 : 19), 1, 10, 14, 12, 14, 0, 0, "wool");
    oval(crown, wool, -2, 5, 15, 15, 13, 14, 0, 0, "wool");
  } else if (cat) {
    if (egg) crown.scale.setScalar(0.62);
    for (const side of sides) {
      const color = side > 0 ? ginger : charcoal;
      oval(crown, color, side * 27, 1, 0, 13, 19, 10, -side * 0.26, 0.74, "ear");
      oval(crown, pink, side * 27, 2, 6, 7, 12, 5, -side * 0.26, 0.7);
    }
  } else if (fox && !egg) {
    for (const side of sides) {
      oval(crown, fur, side * 28, 1, 0, 11, 19, 9, -side * 0.34, 0.65, "ear");
      oval(crown, 0xa54039, side * 28, 2, 6, 6, 13, 5, -side * 0.34, 0.68);
    }
  }
  if (blaze) {
    for (const side of sides) oval(blaze, 0xff671b, side * 7, 9, 0, 4, 10, 5, -side * 0.42, 0.72);
    oval(blaze, 0xffae16, 0, 13, 0, 8, 16, 8, 0.19, 0.88);
    oval(blaze, 0xfff483, 0, 8, 6, 5, 9, 4, 0.15, 0.56);
    oval(blaze, cream, 0, 8, -6, 5, 9, 4, 0.15, 0.56);
  }

  if (egg) {
    oval(pose, fur, 0, 40, 0, 31, 40, 31, 0, 0.18);
    const spot = bunny ? pink : dino ? 0xb4ec43 : sheep ? 0xb292e1 : species === "star" ? 0x87c7ec : cream;
    for (const side of sides) oval(pose, spot, side * 21, 29, 22, 4, 4.5, 4);
    if (bunny) {
      oval(pose, pink, 0, 35, 31, 8, 6, 3);
      for (const side of [-1, 0, 1]) oval(pose, pink, side * 7, side ? 45 : 48, 29, 3, 3.6, 3);
    } else if (dino) {
      for (const side of sides) {
        oval(pose, spot, side * 11, 49 + side * 2, 26, 5, 6, 4, -0.4);
        oval(pose, spot, side * 6, 31 + side * 4, 30, 5, 6, 4, -0.4);
      }
    } else if (species === "panda") {
      bamboo(oval, pose, 0, 39, 31);
      for (const side of sides) {
        oval(crown, charcoal, side * 17, -4, 0, 10, 10, 8);
        oval(pose, charcoal, side * 17, 51, 21, 7, 10, 5, -side * 0.54);
      }
    } else if (cat) {
      oval(pose, ginger, 0, 39, 31, 10, 10, 4);
      oval(pose, 0xffdb63, 0, 39, 34, 8, 8, 4);
      oval(pose, cocoa, 0, 37, 38, 2, 2, 1);
      for (const side of sides) {
        oval(pose, side > 0 ? ginger : charcoal, side * 18, 54, 19, 9, 11, 6);
        oval(pose, pink, side * 13, 42, 28, 10, 3, 3, side * 0.23);
      }
    } else if (species === "hedgehog") {
      for (let i = -2; i <= 2; i++) {
        oval(crown, i % 2 ? cocoa : 0xd68951, i * 10, -3 - i * i * 2, 0, 8, 14, 10, -i * 0.34, 0.65);
      }
      acorn(oval, pose, 38, 31);
    } else if (species === "chestnut") {
      acorn(oval, pose, 38, 31);
      oval(crown, 0x874022, 0, -6, 0, 21, 10, 21);
      oval(crown, 0x753927, 1, 6, 0, 3, 7, 3, -0.35);
    } else if (species === "star") {
      starfish(oval, pose, 0, 40, 31, 15);
      for (const side of sides) oval(crown, spot, side * 6, 3, 0, 6, 12, 6, -side * 0.63);
    } else if (sheep) {
      oval(pose, spot, 0, 39, 30, 16, 16, 4);
      for (const side of sides) oval(pose, wool, side * 7, 37, 34, 6, 5, 4);
      oval(pose, wool, 0, 39, 36, 8, 9, 5);
    }
  } else if (!custom) {
    oval(pose, fur, 0, 24, -7, 27, 23, 31, 0, 0, "body");
    if (fox || dino) oval(pose, cream, 0, 21, 4, 24, 19, 24);
    for (const side of sides) {
      for (const front of [true, false]) {
        const paw = joint(pose, side * (front ? 13 : 21), 16, front ? 13 : -21);
        paws.push(paw);
        oval(paw, sheep ? peach : fur, 0, -3, 0, 7.6, 10, 8);
        oval(paw, sheep ? peach : fur, 0, -9, 3, 9, 7, 10);
      }
    }

    oval(head, sheep ? peach : fur, 0, 0, 0, 42, 31, 36, 0, 0.13, "face");
    if (fox || dino) oval(head, cream, 0, -13, 28, fox ? 29 : 24, 11, dino ? 17 : 11);
    for (const side of sides) {
      const eye = side * 17;
      oval(head, 0x170f24, eye, -1, 32, 4.9, 6.2, 3.4);
      oval(head, 0xffffff, eye - 1.2, 1, 35, 1.6, 1.7, 1);
      oval(head, 0xffeaff, eye + 1.6, -3.5, 35, 0.8, 0.8, 0.6);
      oval(head, pink, side * 27, -11, 27, 8.2, 5, 4.5);
      if (dino) oval(head, 0x9e6843, side * 5, -9, 44, 1.3, 2, 1);
      const lip = dino ? 44 : fox ? 39 : 35;
      const y = dino ? -16 : -11;
      oval(head, ink, side * 1.3, y, lip, 1.95, 0.9, 1, -side * 0.56);
      oval(head, ink, side * 3.6, y, lip - 0.1, 1.95, 0.9, 1, side * 0.56);
    }
    if (!dino) oval(head, bunny || cat ? 0xe35d81 : ink, 0, -8, fox ? 39 : 35, fox ? 3 : 2, 2, 1.6);

    if (tip) {
      for (const side of sides) {
        oval(head, side > 0 ? ginger : charcoal, side * 24, 17, 13, 15, 12, 13, -side * 0.55);
        oval(head, 0x865868, side * 34, -8, 27, 12, 0.9, 1, side * 0.2);
        oval(head, 0x865868, side * 34, -13, 27, 11, 0.9, 1, -side * 0.16);
      }
      oval(pose, pink, 0, 27, 1, 29, 6, 29);
      oval(pose, 0xffcb43, 0, 19, 30, 7, 7, 7);
      oval(pose, cocoa, 0, 17, 36, 1.8, 2, 1);
      oval(tail, ginger, 16, 1, -8, 24, 8, 10, 0.18, 0, "tail");
      oval(tail, ginger, 37, 11, -15, 9, 18, 9, -0.66, 0, "tail");
      oval(tip, charcoal, 4, 9, 0, 9, 16, 9, -0.25, 0, "tail");
      oval(tip, fur, 4, 23, 0, 9, 12, 9, 0.32, 0, "tail");
    } else if (bunny) {
      oval(tail, fur, 0, 3, -16, 12, 11, 12, 0, 0, "tail");
    } else if (dino) {
      for (let i = 0; i < 3; i++) oval(head, 0xa7dc34, 0, 16 - i * 13, -29 - (i ? 6 : 0), 6, 8, 9);
      oval(tail, fur, 0, 0, -16, 10, 10, 23, 0, 0, "tail");
      oval(tail, fur, 0, 7, -32, 7, 15, 9, 0, 0.55, "tail");
      for (let i = 0; i < 2; i++) oval(tail, 0xade544, 0, 10 + i * 5, -19 - i * 10, 4, 6, 5, 0, 0.65);
    } else if (fox) {
      oval(tail, fur, 24, 0, -13, 28, 12, 15, 0.23, 0, "tail");
      oval(tail, cream, 44, 10, -23, 12, 17, 12, -0.58, 0.28, "tail");
    } else {
      for (const side of sides) {
        oval(head, peach, side * 39, 1, 0, 7, 5, 7);
        oval(head, 0xab86dc, side * 30, 10, 20, 12, 12, 11);
        oval(head, 0x8356b7, side * 30, 9, 27, 8, 8, 6);
        oval(head, 0xc5a1ed, side * 30, 8, 31, 5.5, 5.5, 4);
        oval(head, wool, side * 19, 9, -19, 20, 20, 19, 0, 0, "wool");
        oval(pose, wool, side * 19, 25, -10, 12, 17, 19, 0, 0, "wool");
        oval(tail, wool, side * 6, 1, -14, 6, 6, 7, 0, 0, "wool");
      }
      oval(head, wool, 0, 19, -15, 17, 16, 22, 0, 0, "wool");
      oval(head, wool, 0, -3, -32, 15, 15, 14, 0, 0, "wool");
      oval(head, wool, 0, 1, -16, 40, 30, 25, 0, 0, "wool");
      oval(tail, wool, 0, 2, -19, 8, 8, 8, 0, 0, "wool");
    }
  }

  const release = finish();
  // A stroke plays once on its own clock, independent of idle and walk phase.
  function update(time: number, speed: number, joy: number, curl = 0, stroke = 0, gait = 0) {
    const pat = Math.sin(Math.PI * stroke);
    const wave = Math.sin(4 * Math.PI * stroke);
    const sway = Math.sin(time * 3);
    const step = Math.sin(gait);
    const beat = Math.sin(time * 9) * (1 - speed) + step * speed;
    pose.rotation.z = (egg ? 0.03 + joy * 0.18 : 0.025 * speed + joy * 0.08) * sway;
    pose.scale.y = 1 + (0.012 + joy * 0.025) * sway;
    if (custom) {
      if (species === "hedgehog" && stroke > 0) {
        // Peek out again before the end of the stroke.
        curl = Math.max(0, Math.min(1, stroke * 5, (0.62 - stroke) * 5));
        joy = stroke > 0.5 ? Math.sin((stroke - 0.5) * Math.PI * 2) : 0;
      }
      custom(time, speed, joy, curl, pat, wave, gait);
      if (species === "hedgehog") pose.rotation.z += pat * wave * 0.3;
      return;
    }
    if (blaze) {
      blaze.scale.y = 1 + 0.11 * Math.sin(time * 14) + pat * (0.55 + 0.22 * wave);
      blaze.rotation.z = 0.12 * Math.sin(time * 8);
    }
    crown.rotation.z = dino ? sway * (0.12 + joy * 0.32) : 0;
    ears.forEach((ear, i) => {
      ear.rotation.z = (i ? -1 : 1) * (0.31 + 0.06 * sway + beat * (0.12 * speed + 0.26 * joy));
    });
    if (egg) return;
    const hop = Math.max(0, beat) * Math.min(1.4, speed + joy);
    const bound = Math.max(0, step) * speed;
    const bow = fox ? (joy + 0.25 * speed * (1 - joy)) * (0.5 - 0.5 * Math.cos(time * 6)) : 0;
    pose.position.y = sheep ? 2 * (1 - Math.cos(time * 3)) * (1 - speed) + joy * 6 + bound * 9
      : bunny ? hop * 17 : Math.abs(step) * speed * 4 + joy * hop * 3;
    pose.rotation.x = speed * (bunny ? -0.16 * Math.cos(gait) : 0.07 + 0.05 * Math.sin(2 * gait));
    // Lift the outside paw as the body rolls around its center.
    pose.position.y += 22 * Math.abs(pose.rotation.z);
    head.position.y = 51 + sway - 10 * bow + 2 * speed * Math.sin(gait * 2 - 0.5);
    head.rotation.x = -0.09 - joy * 0.15 + bow * 0.48 - hop * 0.08;
    head.rotation.z = sway * (0.035 + joy * 0.12);
    tail.rotation.y = Math.sin(time * (fox ? 6 : 4)) * (0.22 + joy * 0.32) + Math.sin(gait - 0.8) * speed * 0.32;
    tail.rotation.x = 0.12 * sway + bow * 0.32;
    if (tip) {
      tail.rotation.z = 0.09 * sway + 0.15 * speed * step + 0.34 * joy;
      tip.rotation.z = 0.24 + (0.23 + 0.58 * joy) * Math.sin(time * 6 - 0.7);
      tip.rotation.x = 0.3 * Math.sin(time * 4 - 0.8);
    }
    if (bunny) {
      const leap = Math.abs(wave) * pat;
      pose.position.y += 26 * leap;
      ears.forEach((ear, i) => { ear.rotation.z += (i ? -1 : 1) * (pat - leap * 0.84); });
    } else if (dino) {
      crown.rotation.z += pat * wave * 0.9;
      crown.scale.setScalar(1 + pat * 0.38);
      head.rotation.x += pat * (0.32 * wave - 0.16);
    } else if (fox) {
      head.position.y -= pat * 10;
      head.rotation.x += pat * 0.35;
      tail.rotation.y += pat * Math.sin(8 * Math.PI * stroke) * 0.83;
      tail.rotation.x += pat * 0.7;
    } else if (sheep) {
      pose.position.y += 25 * pat;
      pose.rotation.z += 0.36 * pat * wave;
      pose.scale.set(1 + 0.16 * pat, pose.scale.y, 1 + 0.16 * pat);
    } else if (cat) {
      head.rotation.z += 0.42 * pat * wave;
      head.position.x = 8 * pat * wave;
      head.rotation.x -= pat * 0.33;
      tail.rotation.z += 0.62 * pat;
    }
    paws.forEach((paw, i) => {
      const front = i % 2 === 0;
      // Opposite diagonal paws swing together. Sweep each planted foot
      // backward while the body travels forward, then lift on the return.
      const phase = gait + (bunny ? (front ? 0.35 : -0.5) : i === 0 || i === 3 ? 0 : Math.PI);
      const stride = Math.sin(phase) * speed;
      paw.rotation.x = sheep ? 0.25 * Math.sin(time * 3 + i) + stride * 0.4
        : bunny ? (front ? -0.32 : 0.36) * hop : stride * 0.5 - (front ? bow * 0.85 : 0);
      const lift = Math.max(0, Math.cos(phase)) * speed * (bunny ? 4 : 9);
      // Project the rotated toe ellipsoid onto Y to keep the sole above ground.
      const sin = Math.sin(paw.rotation.x);
      const cos = Math.cos(paw.rotation.x);
      const sole = Math.hypot(7 * cos, 10 * sin) + 9 * cos + 3 * sin;
      paw.position.y = Math.max(sole, 16 + lift - (front ? bow * 4 : 0));
      paw.position.z = (front ? 13 + bow * 7 : -21) + stride * 13;
      if (cat && front) {
        const knead = pat * (1 + (i ? wave : -wave));
        paw.position.y += 5 * knead;
        paw.position.z += 8 * knead;
      }
    });
  }

  update(0, 0, 0);
  const bounds = new Box3().setFromObject(pose, true);
  model.scale.setScalar(1 / (bounds.max.y - bounds.min.y));
  model.position.y = -bounds.min.y * model.scale.y;
  return {
    root,
    update,
    dispose() {
      root.removeFromParent();
      release();
    },
  };
}
