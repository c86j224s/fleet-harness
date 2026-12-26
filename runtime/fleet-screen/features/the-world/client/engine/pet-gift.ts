import type { WorldPetGift } from "@fleet-console/protocol/features/the-world/shared/world-state-contract";
import { type Camera, Group, Mesh, MeshBasicMaterial, type Scene, Shape, ShapeGeometry } from "three";

import type { WorldActorSpec } from "../../shared/world-types.js";
import { createBabyPet } from "./baby-pet.js";
import type { LiveActorMotion } from "./choreography-director.js";
import type { MeadowSceneHandle } from "./meadow-scene.js";
import type { PlayerState } from "./player-controller.js";

export function petGiverId(gift: WorldPetGift, actors: readonly WorldActorSpec[]) {
  const owner = gift.giverId ?? actors.find((actor) =>
    actor.role === "commander" && actor.objectiveId === gift.objectiveId)?.commodoreId;
  const matches = actors.filter((actor) => actor.role === "commodore"
    && (owner ? actor.commodoreId === owner : actor.name === gift.giver));
  return matches.length === 1 ? matches[0]!.id : undefined;
}

// Temporarily stage the real giver beside the player without changing their route or work.
export function createPetGift(scene: Scene, meadow: Pick<MeadowSceneHandle, "getGroundHeight">,
  gift: WorldPetGift, giverId: string | undefined, activeEgg: boolean) {
  const root = new Group();
  const egg = gift.egg ? createBabyPet(gift.egg, true) : null;
  if (egg) root.add(egg.root);
  const shape = new Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.24 : 0.135;
    const a = i * Math.PI / 5;
    const x = Math.sin(a) * r, y = Math.cos(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new ShapeGeometry(shape);
  const gold = new MeshBasicMaterial({ color: 0xffbc36, toneMapped: false });
  const shine = new MeshBasicMaterial({ color: 0xfff4bd, toneMapped: false });
  const stars = new Group();
  root.add(stars);
  const count = egg ? 5 : gift.candies;
  for (let i = 0; i < count; i++) {
    const star = new Mesh(geometry, gold);
    const center = new Mesh(geometry, shine);
    center.scale.setScalar(0.68);
    center.position.z = 0.01;
    star.add(center);
    stars.add(star);
  }
  scene.add(root);
  let start = -1, x = 0, z = 0, bearing = 0, phase = 0, side = -1;
  return {
    gift, giverId, activeEgg,
    update(player: PlayerState, camera: Camera, time: number, reduced: boolean, width: number, height: number) {
      if (start < 0) start = time;
      const age = reduced ? 5 : time - start;
      phase = Math.min(1, Math.max(0, (age - 0.65) / 1.05));
      const t = phase * phase * (3 - 2 * phase);
      bearing = Math.atan2(camera.position.x - player.x, camera.position.z - player.z);
      const right = Math.cos(bearing), front = Math.sin(bearing);
      // Leave clearance for the Console sidebar when there is little room on the left.
      const compact = width / 2 < 280 + height * 0.42;
      side = compact ? 1 : -1;
      const depth = compact ? -1.3 : 0.28;
      const approach = (compact ? 2.95 : 2.35) + 1.4 * (1 - Math.min(1, age / 0.65)) ** 2;
      x = player.x + right * approach * side + front * depth;
      z = player.z - front * approach * side + right * depth;
      const target = activeEgg ? 1.6 : compact ? 0.58 : -1.03;
      const offset = side * (approach - 0.72) * (1 - t) + target * t;
      const reach = 0.75 + (depth - 0.28) * (1 - t);
      const gx = player.x + right * offset + front * reach;
      const gz = player.z - front * offset + right * reach;
      egg?.root.scale.setScalar(activeEgg ? 1 + 0.4 * t : 1);
      const restingHeight = activeEgg ? 0.05 : compact ? 1.98 : 0.88;
      const lift = 0.6 * (1 - t) + restingHeight * t + Math.sin(t * Math.PI) * (compact ? 0.95 : 1.65);
      root.position.set(gx, Math.max(-0.05, meadow.getGroundHeight(gx, gz)) + lift, gz);
      root.rotation.y = bearing;
      egg?.update(age, 0, 0);
      stars.quaternion.copy(root.quaternion).invert().multiply(camera.quaternion);
      stars.children.forEach((star, i) => {
        const a = (i - (count - 1) / 2) * (egg ? 0.83 : 0.72);
        star.position.set(Math.sin(a) * 0.7, Math.cos(a) * 0.78 + (egg ? 0.5 : -0.48), 0);
        star.rotation.z = Math.sin(age * 3 + i) * 0.22;
        star.scale.setScalar(egg ? 0.34 + Math.sin(age * 5 + i) * 0.19 : 1.1);
      });
    },
    pose(motion: LiveActorMotion): LiveActorMotion {
      return {
        ...motion, x, z, yaw: bearing - side * 0.83, flightAlt: 0, flightPitch: 0, flightRoll: 0, seatYOffset: 0,
        moving: false, moveSpeed: 0, carrying: false, hopBoost: 0, speech: "", gazeTargetX: null, gazeTargetZ: null,
        worldAnim: phase > 0.6 ? "clap" : "wave", expression: "happy", animPhase: phase, blush: 1,
      };
    },
    dispose() {
      root.removeFromParent();
      egg?.dispose();
      geometry.dispose();
      gold.dispose();
      shine.dispose();
    },
  };
}
