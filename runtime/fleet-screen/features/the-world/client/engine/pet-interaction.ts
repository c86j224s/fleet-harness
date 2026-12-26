import { type Camera, Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, Vector3 } from "three";

// 화면을 향하는 하트 다섯 개가 시차를 두고 머리 위로 피어오른다.
function createHearts() {
  const shape = new Shape();
  shape.moveTo(0, -0.48);
  shape.bezierCurveTo(-0.16, -0.3, -0.52, -0.1, -0.52, 0.18);
  shape.bezierCurveTo(-0.52, 0.52, -0.16, 0.56, 0, 0.3);
  shape.bezierCurveTo(0.16, 0.56, 0.52, 0.52, 0.52, 0.18);
  shape.bezierCurveTo(0.52, -0.1, 0.16, -0.3, 0, -0.48);
  const geometry = new ShapeGeometry(shape, 8);
  const material = new MeshBasicMaterial({ color: 0xff3979, toneMapped: false });
  const group = new Group();
  for (let i = 0; i < 5; i++) group.add(new Mesh(geometry, material));
  let age = Infinity;
  return {
    group,
    start() { age = 0; },
    reset() { age = Infinity; group.visible = false; },
    update(dt: number, camera: Camera, body: Group, reducedMotion: boolean) {
      age += dt;
      group.visible = age < 4.8;
      if (!group.visible) return;
      group.quaternion.copy(body.quaternion).invert().multiply(camera.quaternion);
      group.position.y = 1.23;
      group.children.forEach((heart, i) => {
        const phase = reducedMotion ? 0.45 : (age - i * 0.57) / 2.5;
        heart.visible = phase > 0 && phase < 1 && (!reducedMotion || i === 0);
        if (!heart.visible) return;
        const side = i % 2 ? -1 : 1;
        heart.position.set(side * (0.12 + phase * 0.43), phase * 1.18, 0);
        heart.rotation.z = side * -0.2;
        heart.scale.setScalar((i % 2 ? 0.28 : 0.34) * Math.min(1, phase * 6, (1 - phase) * 4));
      });
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

export interface PetAnchor {
  x: number;
  y: number;
  radius: number;
  moving: boolean;
}

const center = new Vector3();
const edge = new Vector3();

export function projectPet(body: Group, camera: Camera, width: number, height: number, moving: boolean, tilt?: Group): PetAnchor | null {
  center.set(0, 0.48, 0);
  if (tilt) center.applyQuaternion(tilt.quaternion);
  center.multiplyScalar(body.scale.x).applyQuaternion(body.quaternion).add(body.position);
  edge.set(body.scale.x * 0.48, 0, 0).applyQuaternion(camera.quaternion).add(center).project(camera);
  center.project(camera);
  if (center.z < -1 || center.z > 1 || Math.abs(center.x) > 1 || Math.abs(center.y) > 1) return null;
  return {
    x: (center.x + 1) * width / 2,
    y: (1 - center.y) * height / 2,
    moving,
    radius: Math.abs(edge.x - center.x) * width / 2,
  };
}

// The egg, walking companion and roaming pets share one response per body.
export function createPetInteraction(body: Group) {
  const hearts = createHearts();
  body.add(hearts.group);
  let remaining = 0;
  let focused = false;
  let greetingYaw: number | null = null;

  return {
    get active() { return focused || remaining > 0; },
    get focused() { return focused; },
    setFocused(value: boolean) { focused = value; },
    greet: hearts.start,
    pat() {
      remaining = 1;
      hearts.start();
    },
    // Look toward the hand once, without following later camera movement.
    faceHand(camera: Camera, enabled: boolean) {
      if (!enabled) greetingYaw = null;
      else greetingYaw ??= Math.atan2(camera.position.x - body.position.x, camera.position.z - body.position.z);
      return greetingYaw;
    },
    update(dt: number, camera: Camera, reducedMotion: boolean) {
      hearts.update(dt, camera, body, reducedMotion);
      remaining = Math.max(0, remaining - dt / 2.2);
      return reducedMotion || !remaining ? 0 : 1 - remaining;
    },
    reset() {
      remaining = 0;
      focused = false;
      greetingYaw = null;
      hearts.reset();
    },
    dispose: hearts.dispose,
  };
}
