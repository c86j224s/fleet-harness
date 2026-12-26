import { Color, Vector3 } from "three";

type Batch = { positions: number[]; colors: number[] };
export type CoatArea = "face" | "ear" | "body" | "wool" | "tail";

// Grow tapered locks directly from the baked triangles. Their three sides keep
// the fringe visible as the pet turns, without alpha sorting or another pass.
export function createFur(length: number) {
  let seed = 713;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const a = new Vector3(), ab = new Vector3(), ac = new Vector3();
  const normal = new Vector3(), across = new Vector3(), along = new Vector3();
  const root = new Vector3(), tip = new Vector3(), flow = new Vector3();
  const corners = [new Vector3(), new Vector3(), new Vector3()];
  const base = new Color(), end = new Color(), vertex = new Color();
  const sunlight = new Color(0xfff8eb);

  return function grow(batch: Batch, area: CoatArea, centerZ: number, depth: number) {
    const { positions, colors } = batch;
    const offset = positions.length - 9;
    a.fromArray(positions, offset);
    ab.fromArray(positions, offset + 3).sub(a);
    ac.fromArray(positions, offset + 6).sub(a);
    normal.crossVectors(ab, ac);
    // Sample by surface area so small shapes and polar facets stay light.
    const count = Math.floor(normal.length() / 22 + random());
    if (!count) return;
    normal.normalize();
    across.set(normal.z, 0, -normal.x).normalize();
    along.crossVectors(normal, across);
    base.fromArray(colors, offset).add(vertex.fromArray(colors, offset + 3))
      .add(vertex.fromArray(colors, offset + 6)).multiplyScalar(1 / 3);

    for (let i = 0; i < count; i++) {
      const u = Math.sqrt(random());
      const v = random();
      root.copy(a).addScaledVector(ab, u * (1 - v)).addScaledVector(ac, u * v);
      // Leave the expression, blush and ear lining clear, feathering the edges.
      const front = (root.z - centerZ) / depth;
      let scale = area === "wool" ? 1.18 : area === "ear" ? 0.66 : length;
      if (area === "face" || area === "ear") {
        const forehead = Math.max(0, Math.min(1, (root.y - 8) / 10));
        const limit = area === "ear" ? 0.46 : 0.58 + forehead * 0.38;
        scale *= Math.min(1, (limit - front) * 4);
      } else if (area === "body") {
        scale *= Math.min(1, (root.y - 4) / 6, (0.7 - front) * 4);
      }
      if (scale < 0.2) continue;

      // Sweep down the cheeks and back from the crown, with a looser curl in wool.
      const size = scale * (0.62 + random() * 0.64);
      if (area === "tail") flow.set(0, 0.25, -1);
      else flow.set(0, -1, -Math.max(0, normal.y));
      flow.projectOnPlane(normal).setLength((area === "wool" ? 1.4 : 3.2) * size);
      tip.copy(root).addScaledVector(normal, 2.32 * size)
        .add(flow)
        .addScaledVector(across, (random() - 0.5) * 3.2 * size);
      const angle = random() * Math.PI * 2;
      const radius = (0.84 + random() * 0.8) * Math.sqrt(scale);
      for (let j = 0; j < 3; j++) {
        const theta = angle + j * Math.PI * 2 / 3;
        corners[j]!.copy(root).addScaledVector(normal, -0.24)
          .addScaledVector(across, Math.cos(theta) * radius)
          .addScaledVector(along, Math.sin(theta) * radius);
      }
      end.copy(base).lerp(sunlight, 0.07 + random() * 0.15).multiplyScalar(0.96 + random() * 0.12);
      for (let j = 0; j < 3; j++) {
        const p = corners[j]!, q = corners[(j + 1) % 3]!;
        const shade = 0.74 + j * 0.07;
        positions.push(p.x, p.y, p.z, q.x, q.y, q.z, tip.x, tip.y, tip.z);
        colors.push(base.r * shade, base.g * shade, base.b * shade,
          base.r * shade, base.g * shade, base.b * shade, end.r, end.g, end.b);
      }
    }
  };
}
