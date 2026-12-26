import type { WorldPetSpecies } from "@fleet-console/protocol/features/the-world/shared/world-state-contract";
import { type Camera, Group, type Scene } from "three";

import { createBabyPet } from "./baby-pet.js";
import type { ChoreographyDirector } from "./choreography-director.js";
import type { MeadowSceneHandle } from "./meadow-scene.js";
import { createPetInteraction, projectPet, type PetAnchor } from "./pet-interaction.js";
import type { PlayerState } from "./player-controller.js";
import type { NavPoint } from "./world-nav-grid.js";

const traits = {
  mochi: { angle: -1.2, distance: 1.95, pace: 1.55, color: 0xffadca },
  sprout: { angle: 1.2, distance: 1.95, pace: 1.25, color: 0xadf879 },
  flame: { angle: -2.1, distance: 3.55, pace: 1.85, color: 0xffaf55 },
  cloud: { angle: 2.1, distance: 3.55, pace: 1.05, color: 0xd1bfff },
  chestnut: { angle: -0.56, distance: 3.55, pace: 1.95, color: 0xffc18b },
  star: { angle: 0.56, distance: 3.55, pace: 1.15, color: 0x9ceaff },
  panda: { angle: -1.35, distance: 4.85, pace: 1.1, color: 0xffdfae },
  cat: { angle: 1.35, distance: 4.85, pace: 1.75, color: 0xfff3dc },
  hedgehog: { angle: 0, distance: 4.85, pace: 1.35, color: 0xe8a16c },
};
const radius = 0.52;

interface Walker {
  anchor: PetAnchor | null;
  gait: number;
  body: Group;
  rig: ReturnType<typeof createBabyPet>;
  interaction: ReturnType<typeof createPetInteraction>;
  visitIn: number;
  approaching: boolean;
  nuzzle: number;
  home: NavPoint | null;
  route: NavPoint[];
  pause: number;
  nearby: boolean;
  joy: number;
  curlAge: number | null;
}

export function createPetWalk(
  scene: Scene,
  meadow: Pick<MeadowSceneHandle, "isWalkable" | "getGroundHeight" | "getNavGrid">,
  director: Pick<ChoreographyDirector, "spawnBurst">,
) {
  const pets = new Map<WorldPetSpecies, Walker>();
  const nav = meadow.getNavGrid();
  const companions: NavPoint[] = [];

  function setReleasedPets(species: readonly WorldPetSpecies[]): void {
    for (const [kind, pet] of pets) {
      if (species.includes(kind)) continue;
      scene.remove(pet.body);
      pet.interaction.dispose();
      pet.rig.dispose();
      pets.delete(kind);
    }
    for (const kind of species) {
      if (pets.has(kind)) continue;
      const body = new Group();
      const rig = createBabyPet(kind);
      body.add(rig.root);
      body.scale.setScalar(1.18);
      body.visible = false;
      scene.add(body);
      pets.set(kind, {
        body, rig, interaction: createPetInteraction(body), anchor: null, gait: 0,
        home: null, route: [], pause: 0, nearby: false, joy: 0, curlAge: null,
        visitIn: 6 + pets.size * 4, approaching: false, nuzzle: 0,
      });
    }
  }

  function hasVisitor(): boolean {
    for (const pet of pets.values()) {
      if (pet.approaching || pet.nuzzle > 0) return true;
    }
    return false;
  }

  function occupied(pet: Walker, x: number, z: number): boolean {
    // 새 알 옆으로 방생할 때 알과 겹치지 않도록 자리를 비워 둔다.
    for (const reserved of companions) {
      const d = Math.hypot(reserved.x - x, reserved.z - z);
      const from = pet.body.position;
      if (d < 1.48 && (!pet.home || d <= Math.hypot(reserved.x - from.x, reserved.z - from.z))) return true;
    }
    for (const other of pets.values()) {
      if (pet === other || !other.home) continue;
      const pos = other.body.position;
      if (Math.hypot(pos.x - x, pos.z - z) < 1.18) return true;
    }
    return false;
  }

  // 첫 배치는 카메라 좌우로 엇갈리게 펼치고, 막힌 자리만 주변에서 다시 찾는다.
  function chooseSpot(pet: Walker, center: NavPoint, angle: number, distance: number): NavPoint | null {
    for (let i = 0; i < 16; i++) {
      const a = angle + i * 2.4;
      const r = distance + Math.floor(i / 4) * 0.8;
      const x = center.x + Math.sin(a) * r;
      const z = center.z + Math.cos(a) * r;
      if (nav.isOpen(x, z) && meadow.isWalkable(x, z, radius) && !occupied(pet, x, z)
        && nav.hasLineOfSight(center.x, center.z, x, z, false)) return { x, z };
    }
    return null;
  }

  function update(
    dt: number,
    time: number,
    player: PlayerState,
    camera: Camera,
    visible: boolean,
    reducedMotion: boolean,
    carePosition: NavPoint | null, companionPosition: NavPoint | null,
    width: number, height: number,
  ): void {
    companions.length = 0;
    if (carePosition) companions.push(carePosition);
    if (companionPosition) companions.push(companionPosition);
    if (visible && pets.size) camera.updateMatrixWorld();
    for (const [kind, pet] of pets) {
      const { body, rig } = pet;
      const pos = body.position;
      const { angle, pace, color } = traits[kind];
      pet.anchor = null;
      body.visible = visible;
      if (!visible) continue;
      pet.pause = Math.max(0, pet.pause - dt);
      const firstAppearance = !pet.home;
      // 캠프 건설 등으로 현재 자리가 막히면 새 지형 위에 다시 배치한다.
      if (!pet.home || !meadow.isWalkable(pos.x, pos.z, radius)) {
        body.visible = false;
        if (!pet.home && pet.pause > 0) continue;
        const bearing = Math.atan2(camera.position.x - player.x, camera.position.z - player.z);
        pet.approaching = false;
        pet.nuzzle = 0;
        pet.home = chooseSpot(pet, player, bearing + angle, traits[kind].distance);
        pet.pause = 0.8;
        if (!pet.home) continue;
        body.visible = true;
        pos.set(pet.home.x, 0, pet.home.z);
        body.rotation.y = Math.atan2(player.x - pos.x, player.z - pos.z);
        pet.route.length = 0;
        pet.nearby = false;
        pet.curlAge = null;
      }

      const distance = Math.hypot(player.x - pos.x, player.z - pos.z);
      const grounded = !player.flying && !player.diving && player.onGround;
      if (distance > 9 || player.flightAlt > 3) pet.nearby = false;
      if (!pet.nearby && grounded && distance < 6 && nav.hasLineOfSight(pos.x, pos.z, player.x, player.z, false)) {
        pet.nearby = true;
        pet.approaching = false;
        pet.interaction.greet();
        pet.joy = 1;
        pet.pause = 2.6 + pace;
        pet.route.length = 0;
        if (!firstAppearance && distance > 2.5) {
          const towardPet = Math.atan2(pos.x - player.x, pos.z - player.z);
          const spot = chooseSpot(pet, player, towardPet, 1.8);
          if (spot) pet.route = nav.findPath(pos.x, pos.z, spot.x, spot.z);
        }
        if (!reducedMotion) director.spawnBurst(pos.x, meadow.getGroundHeight(pos.x, pos.z) + 1.25, pos.z, color, 7);
      }

      // 도토리 쪽으로 빠르게 다가올 때 한 번만 웅크렸다가 천천히 몸을 편다.
      let curl = 0;
      if (kind === "hedgehog") {
        if (reducedMotion || (distance > 6 && pet.curlAge !== null && pet.curlAge >= 1.1)) {
          pet.curlAge = null;
        } else if (pet.curlAge !== null) {
          pet.curlAge += dt;
          const t = Math.max(0, Math.min(1, pet.curlAge / 0.18, (1.1 - pet.curlAge) / 0.56));
          curl = t * t * (3 - 2 * t);
        } else if (grounded && distance < 4.5
          && (pos.x - player.x) * player.vx + (pos.z - player.z) * player.vz > 7 * distance
          && nav.hasLineOfSight(pos.x, pos.z, player.x, player.z, false)) {
          pet.curlAge = 0;
        }
      }

      // 플레이어가 멀어졌다 돌아오지 않아도 한 마리씩 곁을 찾아온다.
      const resting = grounded && !player.walking;
      pet.visitIn = Math.max(0, pet.visitIn - dt);
      if (pet.approaching && (!resting || distance > 10)) {
        pet.approaching = false;
        pet.route.length = 0;
      }
      if (!pet.interaction.active && resting && pet.visitIn === 0 && distance < 9 && !hasVisitor()) {
        pet.visitIn = 12 + Math.random() * 7;
        const towardPet = Math.atan2(pos.x - player.x, pos.z - player.z);
        const spot = chooseSpot(pet, player, towardPet, 1.02);
        if (spot && Math.hypot(spot.x - player.x, spot.z - player.z) < 1.2) {
          pet.approaching = true;
          pet.route = nav.hasLineOfSight(pos.x, pos.z, spot.x, spot.z, false)
            ? [spot] : nav.findPath(pos.x, pos.z, spot.x, spot.z);
        }
      }
      if (pet.approaching && distance < 1.15) {
        pet.approaching = false;
        pet.route.length = 0;
        pet.pause = 2.8;
        pet.nuzzle = 2.4;
        pet.joy = 1;
        pet.interaction.greet();
      }
      if (!pet.route.length && pet.pause <= 0) {
        const spot = chooseSpot(pet, pet.home, Math.random() * Math.PI * 2, 1.5 + Math.random() * 3);
        if (spot) pet.route = nav.findPath(pos.x, pos.z, spot.x, spot.z);
        pet.pause = 1 + Math.random() * 2;
      }

      // Step aside as the egg passes instead of respawning beside the player.
      const reserved = companions.find(point => Math.hypot(point.x - pos.x, point.z - pos.z) < 1.48);
      if (reserved) {
        const away = Math.atan2(pos.x - reserved.x, pos.z - reserved.z);
        const spot = chooseSpot(pet, reserved, away, 1.65);
        if (spot) {
          pet.route = [spot];
          pet.nuzzle = 0;
          pet.approaching = false;
        }
      }
      const interacting = pet.interaction.active;
      const next = (curl > 0 || interacting) && !reserved ? undefined : pet.route[0];
      let speed = 0;
      let yaw = pet.interaction.faceHand(camera, interacting) ?? body.rotation.y;
      if (next) {
        const dx = next.x - pos.x;
        const dz = next.z - pos.z;
        const remaining = Math.hypot(dx, dz);
        const rate = pace * (pet.approaching || pet.joy > 0 ? 1.8 : 1) * (reducedMotion ? 0.55 : 1);
        yaw = Math.atan2(dx, dz);
        const alignment = Math.max(0, Math.cos(yaw - body.rotation.y));
        const step = Math.min(1, rate * dt * alignment / Math.max(0.001, remaining));
        const x = pos.x + dx * step;
        const z = pos.z + dz * step;
        const toPlayer = Math.hypot(player.x - x, player.z - z);
        if (!meadow.isWalkable(x, z, radius) || occupied(pet, x, z)
          || (grounded && toPlayer < (pet.approaching ? 0.94 : 1.25) && toPlayer < distance)) {
          pet.route.length = 0;
        } else {
          pos.x = x;
          pos.z = z;
          pet.gait += remaining * step * 2 * Math.PI / 1.52;
          speed = Math.min(1, rate * alignment / 2);
          if (remaining < 0.12) pet.route.shift();
        }
        if (!pet.route.length) {
          pet.pause = 1.2 + Math.random() * 2;
          if (Math.hypot(player.x - pos.x, player.z - pos.z) >= 1.15) pet.approaching = false;
        }
      } else if (!interacting && pet.joy > 0 && pet.joy < 0.7) {
        yaw = Math.atan2(player.x - pos.x, player.z - pos.z);
      }

      if (pet.nuzzle > 0) {
        pet.nuzzle = resting && distance < 1.45 ? Math.max(0, pet.nuzzle - dt) : 0;
        yaw = Math.atan2(player.x - pos.x, player.z - pos.z);
      }
      const rub = reducedMotion ? 0 : Math.sin(pet.nuzzle * Math.PI / 2.4);
      rig.root.rotation.x = rub * 0.32;
      rig.root.rotation.z = rub * Math.sin(pet.nuzzle * 8) * 0.22;
      rig.root.position.z = rub * 0.13;
      const turn = yaw - body.rotation.y;
      body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 7));
      pos.y = meadow.getGroundHeight(pos.x, pos.z);
      if (!reducedMotion && !pet.nuzzle) pos.y += Math.abs(Math.sin(pet.joy * Math.PI * 4)) * pet.joy * 0.32 * (1 - curl);
      const stroke = pet.interaction.update(dt, camera, reducedMotion);
      rig.update(reducedMotion ? 0 : time + angle + 3, reducedMotion ? 0 : speed, reducedMotion ? 0 : pet.joy,
        curl, stroke, reducedMotion ? 0 : pet.gait);
      pet.anchor = projectPet(body, camera, width, height, player.walking);
      pet.joy = Math.max(0, pet.joy - dt / 2);
    }
  }

  return {
    setReleasedPets, update,
    forEachBody(visit: (body: Group) => void) {
      for (const pet of pets.values()) visit(pet.body);
    },
    anchor: (kind: WorldPetSpecies) => pets.get(kind)?.anchor ?? null,
    focus(kind: WorldPetSpecies, value: boolean) {
      const pet = pets.get(kind);
      if (!pet) return;
      pet.interaction.setFocused(value);
      if (value) {
        pet.nuzzle = pet.joy = 0;
        pet.approaching = false;
        pet.route.length = 0;
      }
    },
    pat(kind: WorldPetSpecies) {
      pets.get(kind)?.interaction.pat();
    },
    dispose: () => setReleasedPets([]),
  };
}
