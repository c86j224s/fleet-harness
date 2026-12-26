import type { WorldPetNest } from "@fleet-console/protocol/features/the-world/shared/world-state-contract";
import {
  type Camera, CatmullRomCurve3, Group, Mesh, MeshBasicMaterial, Raycaster, type Scene, TubeGeometry, Vector3,
} from "three";

import { createBabyPet } from "./baby-pet.js";
import type { ChoreographyDirector } from "./choreography-director.js";
import type { MeadowSceneHandle } from "./meadow-scene.js";
import { createPetInteraction, projectPet, type PetAnchor } from "./pet-interaction.js";
import type { PlayerState } from "./player-controller.js";
import type { NavPoint } from "./world-nav-grid.js";

// Trace once over the resting shell, including the raised markings of each species.
function createCrack(root: Group) {
  root.updateMatrixWorld(true);
  const ray = new Raycaster();
  ray.ray.direction.set(0, 0, -1);
  const corners = [
    [-0.08, 0.71], [0.045, 0.6], [-0.04, 0.55], [0.13, 0.45],
    [0.01, 0.39], [0.09, 0.31], [-0.04, 0.22], [-0.01, 0.14],
  ] as const;
  const points: Vector3[] = [];
  corners.forEach(([x, y], i) => {
    const [px, py] = corners[i - 1] ?? corners[0];
    for (let step = i ? 1 : 4; step <= 4; step++) {
      ray.ray.origin.set(px + (x - px) * step / 4, py + (y - py) * step / 4, 1);
      const hit = ray.intersectObject(root, true)[0];
      if (hit) points.push(hit.point);
    }
  });
  if (points.length < 2) return null;
  const geometry = new TubeGeometry(new CatmullRomCurve3(points), 56, 0.014, 6, false);
  const material = new MeshBasicMaterial({ color: 0x663954 });
  const line = new Mesh(geometry, material);
  root.add(line);
  return {
    reveal(progress: number) {
      geometry.setDrawRange(0, Math.ceil(progress * 56) * 6 * 6);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

export function createPetCare(
  scene: Scene,
  meadow: Pick<MeadowSceneHandle, "isWalkable" | "getGroundHeight" | "getNavGrid">,
  director: Pick<ChoreographyDirector, "spawnBurst">,
  other?: () => NavPoint | null,
) {
  const body = new Group();
  const pos = body.position;
  const nav = meadow.getNavGrid();
  const interaction = createPetInteraction(body);
  let rig: ReturnType<typeof createBabyPet> | null = null;
  let crack: ReturnType<typeof createCrack> = null;
  let species: WorldPetNest["current"] = null;
  let hatched = false;
  let fed = 0;
  let feedTarget: 3 | 6 = 3;
  let lastX = 0;
  let lastZ = 0;
  let following = false;
  let idle = 0;
  let course = 0;
  let side = other ? -1 : 1;
  let pace = 0;
  let gait = 0;
  let stride = 0;
  let stalled = 0;
  let presence = 1;
  let progress = 0;
  let endingStroke = 0;
  let placed = false;
  let heading = 0;
  let aspect = 1;
  let reaction = 0;
  let burst = false;
  let route: NavPoint[] = [];
  let repath = 0;
  body.visible = false;
  scene.add(body);

  function clearModel() {
    crack?.dispose();
    crack = null;
    rig?.dispose();
    rig = null;
    interaction.reset();
    progress = 0;
    endingStroke = 0;
    stop();
    presence = 1;
    body.visible = false;
  }

  function setNest(nest: Pick<WorldPetNest, "current" | "hatched" | "fed" | "feedTarget">) {
    const changed = species !== nest.current;
    const born = !changed && !hatched && nest.hatched;
    if (changed || hatched !== nest.hatched) {
      clearModel();
      if (!born) placed = false;
      reaction = 0;
      burst = false;
      if (nest.current) {
        rig = createBabyPet(nest.current, !nest.hatched);
        if (!nest.hatched) crack = createCrack(rig.root);
        body.add(rig.root);
      }
    }
    if (born || (!changed && nest.fed > fed)) {
      reaction = 1;
      burst = true;
    }
    species = nest.current;
    hatched = nest.hatched;
    fed = nest.fed;
    feedTarget = nest.feedTarget;
  }

  function rub(value: number) {
    if (fed !== feedTarget || hatched) return;
    // A completed stroke can end before the next frame receives the hatch.
    endingStroke = progress === 1 && value === 0 ? 0.3 : 0;
    progress = Math.min(1, Math.max(0, value));
  }

  function spawnBeside(player: PlayerState, camera: Camera) {
    const bearing = Math.atan2(camera.position.x - player.x, camera.position.z - player.z);
    // In portrait, keep a lone pet on the side away from the sidebar.
    const portrait = aspect < 0.9;
    const neighbor = other?.();
    const side = other && (!portrait || neighbor) ? -1 : 1;
    const spread = portrait ? Math.PI - Math.min(0.94, aspect * (side < 0 ? 1 : 1.25)) : 1.15;
    for (let i = 0; i < 16; i++) {
      const angle = bearing + side * ((i % 2 ? -1 : 1) * spread + Math.floor(i / 2) * 2.4);
      const distance = i < 8 ? (portrait ? 2.1 : 1.75) : 1.3;
      const x = player.x + Math.sin(angle) * distance;
      const z = player.z + Math.cos(angle) * distance;
      if (neighbor && Math.hypot(x - neighbor.x, z - neighbor.z) < 1.48) continue;
      if (meadow.isWalkable(x, z, 0.52) && nav.isOpen(x, z)
        && nav.hasLineOfSight(player.x, player.z, x, z, false)) return { x, z };
    }
    return null;
  }

  function stop() {
    pace = 0;
    following = false;
    route.length = 0;
    repath = 0;
    stalled = 0;
  }

  function follow(player: PlayerState, dt: number) {
    if (dt <= 0) return 0;
    const dx = player.x - lastX;
    const dz = player.z - lastZ;
    const travel = Math.hypot(dx, dz);
    const gap = Math.hypot(pos.x - player.x, pos.z - player.z);
    const neighbor = other?.();
    const crowded = neighbor && Math.hypot(neighbor.x - pos.x, neighbor.z - pos.z) < 1.28;
    if (travel > 0.001) {
      // Pick the nearer flank on departure or reversal. Keep it through bends.
      const dir = Math.atan2(dx, dz);
      const cross = (pos.x - player.x) * dz / travel - (pos.z - player.z) * dx / travel;
      const turn = dir - course;
      if (!following || Math.cos(turn) < -0.55) {
        if (Math.abs(cross) > 0.25) side = Math.sign(cross);
        course = dir;
      } else {
        course += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-travel * 1.8));
      }
      idle = 0;
    } else idle += dt;

    // Leave room for a few player steps before setting off. A nearby pet
    // waits where it stopped, even if the camera or viewport moves.
    if (!following && gap < 2.45 && gap > 1.23 && !crowded && meadow.isWalkable(pos.x, pos.z, 0.48)) return 0;
    following = true;
    const across = aspect < 0.9 ? Math.max(0.82, Math.min(1.24, aspect * 2.3)) : 1.33;
    const behind = 1.04;
    const sx = Math.sin(course);
    const sz = Math.cos(course);
    let goal: NavPoint | null = null;
    for (const flank of [side, 0, -side]) {
      const back = flank ? behind : 1.75;
      const x = player.x - sx * back + sz * across * flank;
      const z = player.z - sz * back - sx * across * flank;
      if (neighbor && Math.hypot(neighbor.x - x, neighbor.z - z) < 1.38) continue;
      if (!meadow.isWalkable(x, z, 0.52) || !nav.isOpen(x, z)) continue;
      goal = { x, z };
      if (flank) side = flank;
      break;
    }
    goal ??= player;
    repath -= dt;
    let next: NavPoint | undefined = goal;
    if (nav.hasLineOfSight(pos.x, pos.z, goal.x, goal.z, false)) {
      route.length = 0;
      repath = 0;
    } else {
      if (repath <= 0) {
        route = nav.findPath(pos.x, pos.z, goal.x, goal.z);
        repath = 0.25;
      }
      while (route[0] && Math.hypot(route[0].x - pos.x, route[0].z - pos.z) < 0.24) route.shift();
      next = route[0];
    }
    if (!next) {
      pace = 0;
      return 0;
    }

    let tx = next.x - pos.x;
    let tz = next.z - pos.z;
    const remaining = Math.hypot(tx, tz);
    if (idle > 0 && gap > 1.2 && !crowded && ((next === goal && remaining < 0.25) || gap < 1.94)) {
      stop();
      return 0;
    }
    // Bend the approach around the player rather than pushing the pet
    // along with them, especially when the player doubles back.
    if (gap < 2.5 && gap > 0.001) {
      const nx = (pos.x - player.x) / gap;
      const nz = (pos.z - player.z) / gap;
      const inward = -(tx * nx + tz * nz);
      if (inward > gap - 0.9 && Math.abs(tx * nz - tz * nx) < 1.2) {
        const tangent = Math.sign(sz * side * nz + sx * side * nx) || side;
        const avoid = Math.max(0, 2.5 - gap);
        tx += nx * inward * Math.min(1, avoid) + nz * tangent * avoid;
        tz += nz * inward * Math.min(1, avoid) - nx * tangent * avoid;
      }
    }
    if (Math.hypot(tx, tz) < 0.001) return 0;
    const desired = Math.atan2(tx, tz);
    const delta = Math.atan2(Math.sin(desired - heading), Math.cos(desired - heading));
    const turn = Math.max(-dt * 10, Math.min(dt * 10, delta));
    heading += turn;
    const target = Math.min(13.5, remaining * 6.5, Math.sqrt(92 * remaining));
    pace += Math.max(-44 * dt, Math.min(27 * dt, target - pace));
    const step = Math.min(remaining, pace * dt) * Math.max(0, Math.cos(delta - turn));
    const x = pos.x + Math.sin(heading) * step;
    const z = pos.z + Math.cos(heading) * step;
    if (!meadow.isWalkable(x, z, 0.48)
      || (neighbor && Math.hypot(neighbor.x - x, neighbor.z - z) < 1.16 && !crowded)) {
      repath = 0;
      pace = 0;
      return 0;
    }
    pos.x = x;
    pos.z = z;
    return step / dt;
  }

  function update(
    dt: number, time: number, player: PlayerState, camera: Camera,
    visible: boolean, reducedMotion: boolean, width: number, height: number,
  ): PetAnchor | null {
    body.visible = visible && !!rig;
    if (!visible || !rig) return null;
    aspect = width / Math.max(1, height);
    const distance = Math.hypot(player.x - pos.x, player.z - pos.z);
    const emerging = hatched && reaction > 0;
    let speed = 0;
    const moving = player.walking || player.x !== lastX || player.z !== lastZ;
    const hold = !moving && (interaction.active || emerging) && distance >= 1.2 && distance < 2.25
      && meadow.isWalkable(pos.x, pos.z, 0.48);
    const elapsed = Math.min(dt, 0.05);
    if (placed && !hold) {
      speed = follow(player, elapsed);
      stalled = speed < 0.01 && (distance > 2.5 || distance < 1.1
        || !meadow.isWalkable(pos.x, pos.z, 0.48)) ? stalled + elapsed : 0;
    } else stop();
    lastX = player.x;
    lastZ = player.z;

    // An unreachable island or new building can strand the pet. Only reset
    // its position once it has disappeared, then grow back into view.
    if (placed && stalled > 0.8) {
      presence = Math.max(0, presence - elapsed * 5);
      if (presence === 0) placed = false;
    } else presence = Math.min(1, presence + elapsed * 5);
    const relocate = !placed;
    if (relocate) {
      const spot = spawnBeside(player, camera);
      if (!spot) {
        body.visible = false;
        return null;
      }
      pos.x = spot.x;
      pos.z = spot.z;
      placed = true;
      course = player.yaw;
      heading = Math.atan2(player.x - pos.x, player.z - pos.z);
      idle = gait = stride = 0;
      stop();
    }

    pos.y = meadow.getGroundHeight(pos.x, pos.z);
    if (!hatched) {
      // The crack and raised shell markings must stay visible for hatching.
      body.rotation.y = Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z);
    } else {
      const greeting = interaction.faceHand(camera, !moving && !following && (interaction.active || emerging));
      if (greeting !== null) heading = greeting;
      else if (!following && idle > 0.45) heading = Math.atan2(player.x - pos.x, player.z - pos.z);
      const turn = heading - body.rotation.y;
      body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn))
        * (relocate || following || reducedMotion ? 1 : 1 - Math.exp(-dt * 5));
      heading = body.rotation.y;
      gait += speed * elapsed * Math.PI * 2 / (1.32 + Math.min(1.8, speed * 0.17));
      stride += (Math.min(1, speed / 3.4) - stride) * (1 - Math.exp(-dt * 18));
      if (stride < 0.001) stride = 0;
    }
    if (burst && !reducedMotion) {
      director.spawnBurst(pos.x, pos.y + 0.85, pos.z, 0xffd44d, hatched ? 24 : 10);
      if (hatched) director.spawnBurst(pos.x, pos.y + 1.2, pos.z, 0xffb5df, 16);
    }
    burst = false;
    const joy = reducedMotion ? 0 : reaction;
    const bounce = Math.sin(joy * Math.PI);
    const size = hatched ? 1.35 * (1 - joy ** 4 * 0.6) : 1.4 + 0.48 * fed / feedTarget;
    body.scale.setScalar(presence * size * (1 + bounce * 0.12));
    pos.y += bounce * (hatched ? 0.65 : 0.28);
    if (hatched) {
      const stroke = interaction.update(dt, camera, reducedMotion);
      rig.update(reducedMotion ? 0 : time, reducedMotion ? 0 : stride, joy, 0,
        stroke, reducedMotion ? 0 : gait);
    } else {
      // Rock the whole egg so the seam stays attached to the shell.
      const stroke = endingStroke > 0 ? 1 : progress;
      endingStroke = Math.max(0, endingStroke - dt);
      rig.root.rotation.z = reducedMotion ? 0 : Math.sin(time * 3) * 0.035
        + Math.sin(time * 21) * (stroke * 0.24 + bounce * 0.12);
      crack?.reveal(stroke);
    }
    reaction = Math.max(0, reaction - dt / (hatched ? 1.15 : 0.68));

    camera.updateMatrixWorld();
    return presence < 0.5 ? null : projectPet(body, camera, width, height, player.walking, interaction.focused ? undefined : rig.root);
  }

  return {
    setNest, rub, update,
    pat() {
      if (hatched) interaction.pat();
    },
    setFocused: interaction.setFocused,
    position: () => body.visible ? pos : null,
    body,
    dispose() {
      clearModel();
      interaction.dispose();
      scene.remove(body);
    },
  };
}
