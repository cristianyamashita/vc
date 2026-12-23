// Reads the model packs in models/. They hold plain vertex data and WebP
// images, so the game needs no general glTF loader.
const arrays = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5126: Float32Array };
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

async function download(name, progress, options) {
  const response = await fetch(new URL('./models/' + name, import.meta.url), options);
  if (!response.ok) throw new Error(name + ' ' + response.status);
  if (!progress) return response.arrayBuffer();
  const parts = [], reader = response.body.getReader();
  let size, at = 0;
  for (let part; !(part = await reader.read()).done; parts.push(part.value)) {
    // The file itself says how long it is, also when the host compresses it.
    if (!at && part.value.length > 11) size = new DataView(part.value.buffer, part.value.byteOffset).getUint32(8, true);
    at += part.value.length;
    if (size) progress(at / size);
  }
  return new Blob(parts).arrayBuffer();
}
// Starts a large download while the code that reads the pack is still on its
// way, without taking the connection from that code.
const early = new Map();
export function prefetch(name, progress) {
  const data = download(name, progress, { priority: 'low' });
  data.catch(() => {}); // openPack() reports it
  early.set(name, data);
}

export async function openPack(name) {
  const data = await (early.get(name) ?? download(name));
  early.delete(name);
  const size = new DataView(data).getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, size)));
  const start = 28 + size;
  return {
    json,
    read(i) {
      const a = json.accessors[i], v = json.bufferViews[a.bufferView], type = arrays[a.componentType];
      const width = v.byteStride ? v.byteStride / type.BYTES_PER_ELEMENT : widths[a.type];
      return new type(data, start + (v.byteOffset ?? 0), a.count * width);
    },
    image(i, options) {
      const { bufferView, mimeType } = json.images[i], v = json.bufferViews[bufferView];
      const blob = new Blob([new Uint8Array(data, start + v.byteOffset, v.byteLength)], { type: mimeType });
      return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...options });
    },
  };
}

// Arms and weapons seen by their owner may touch the eye or reach into a wall.
// This variant of a material moves the near plane to 2 cm and is drawn in front
// of everything farther than a hand's breadth. The depth stays an affine function
// of 1/w, or fingers and weapon would cut into each other between vertices.
export function closeUp(material) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\ngl_Position.z = -.28 * gl_Position.w - .0144;',
    );
  };
  material.customProgramCacheKey = () => key + '::close';
  return material;
}
