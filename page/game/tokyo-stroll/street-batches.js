// Street furniture is static. Keep one cube and one transform and tint per
// box, instead of copying 24 positions, colours, normals and 36 indices.
Tokyo.streetBatches = (material) => {
  const { T, Batch } = Tokyo;
  const cube = new T.BoxGeometry();
  const white = new Float32Array(cube.attributes.position.count * 3).fill(1);
  cube.setAttribute('color', new T.BufferAttribute(white, 3));
  const rotation = new T.Euler(0, 0, 0, 'YXZ');
  const matrix = new T.Matrix4();
  const scale = new T.Vector3();
  const colour = new T.Color();
  class StreetBatch extends Batch {
    transforms = [];
    tints = [];
    box(x, y, z, w, h, d, tint, yaw = 0, roll = 0) {
      // Fit long curb and road paint strips to the changing gradient,
      // retaining instancing and a shared unit cube.
      const terrain = Tokyo.terrain;
      const low = y < 0.4 && h < 0.4;
      if (low && Math.max(w, d) > 3.2 && terrain.near(x, z, Math.max(w, d) / 2)) {
        const wide = w > d,
          step = (wide ? w : d) / 4;
        const dx = step * (wide ? Math.cos(yaw) : Math.sin(yaw));
        const dz = step * (wide ? -Math.sin(yaw) : Math.cos(yaw));
        for (const s of [-1, 1])
          this.box(x + s * dx, y, z + s * dz, wide ? w / 2 : w, h, wide ? d : d / 2, tint, yaw, roll);
        return;
      }
      y += terrain.elevation({ x, z });
      matrix.makeRotationFromEuler(rotation.set(0, yaw, roll));
      matrix.scale(scale.set(w, h, d)).setPosition(x, y, z);
      if (low && terrain.near(x, z)) {
        const e = matrix.elements;
        for (const i of [0, 8]) {
          const dx = e[i] / 2,
            dz = e[i + 2] / 2;
          e[i + 1] +=
            terrain.elevation({ x: x + dx, z: z + dz }) - terrain.elevation({ x: x - dx, z: z - dz });
        }
      }
      matrix.toArray(this.transforms, this.transforms.length);
      colour.set(tint).toArray(this.tints, this.tints.length);
    }
    finish(group, castShadow = true) {
      if (this.vertices.length) {
        const mesh = this.mesh(material);
        mesh.castShadow = castShadow;
        group.add(mesh);
      }
      if (!this.transforms.length) return;
      const boxes = new T.InstancedMesh(cube, material, this.transforms.length / 16);
      boxes.instanceMatrix.array.set(this.transforms);
      boxes.instanceColor = new T.InstancedBufferAttribute(new Float32Array(this.tints), 3);
      boxes.castShadow = castShadow;
      boxes.receiveShadow = true;
      boxes.computeBoundingBox();
      boxes.boundingSphere = boxes.boundingBox.getBoundingSphere(new T.Sphere());
      group.add(boxes);
    }
  }
  // Markings used to share a single bounding sphere spanning all of Sumida.
  // Partition at paint time so the camera and its reflection can cull independently.
  const tiles = new Map();
  function tile(x, z) {
    const key = Math.floor(x / 168) * 1000 + Math.floor(z / 168);
    if (!tiles.has(key)) tiles.set(key, new StreetBatch());
    return tiles.get(key);
  }
  const paint = {
    box(x, y, z, ...args) {
      tile(x, z).box(x, y, z, ...args);
    },
    quad(a, ...args) {
      tile(a.x, a.z).quad(a, ...args);
    },
    finish(scene) {
      const patches = [];
      for (const batch of tiles.values()) {
        const patch = new T.Group();
        batch.finish(patch, false);
        Tokyo.terrain.conform(patch);
        const bounds = new T.Box3().setFromObject(patch);
        scene.add(patch);
        patches.push({ bounds, patch });
      }
      tiles.clear();
      const eye = new T.Vector3();
      return (p) => {
        eye.set(p.x, 0, p.z);
        // The furthest clear-weather fog plane is 432 m. Include the chase
        // camera, the stream update interval and the entire intersecting patch.
        for (const { patch, bounds } of patches) patch.visible = bounds.distanceToPoint(eye) < 605;
      };
    },
  };
  return { StreetBatch, paint };
};
