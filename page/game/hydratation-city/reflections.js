import * as T from 'three';

// A single environment probe for the block around the observer. Layer 1
// includes the actual façades, shops, trees, lamps and sky. Cars never
// capture themselves and mirrors never trigger another capture.
export function cityReflections(scene, gpu) {
  const probe = { value: null },
    amount = { value: 0 };
  const attached = new WeakSet();
  function bind(material, finish) {
    if (attached.has(material)) return;
    attached.add(material);
    const compile = material.onBeforeCompile,
      key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + '::' + finish;
    const response = {
      facade: 'pane*(.28+.39*fresnel)*(.76+.24*bay)',
      shop: 'glassy*(.07+.55*fresnel)',
      tint: '.47+.41*fresnel',
      metal: '.32+.43*fresnel',
      paint: '.085+.50*fresnel',
      lacquer: '.025+.33*fresnel',
      weapon: 'metalnessFactor*(.22+.6*fresnel)*(1.-.6*roughnessFactor)',
    }[finish];
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      Object.assign(shader.uniforms, { cityProbe: probe, probeStrength: amount });
      shader.fragmentShader =
        'uniform samplerCube cityProbe;uniform float probeStrength;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          if(probeStrength>.001){
            vec3 V=normalize(vViewPosition);
            vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
            float fresnel=pow(1.-clamp(dot(V,normal),0.,1.),3.);
            float coat=probeStrength*(${response});
            vec3 reflected=textureCube(cityProbe,R).rgb;
            // Emission belongs to the interior behind the glass.
            outgoingLight=mix(outgoingLight,reflected+totalEmissiveRadiance,coat);
          }
          #include <opaque_fragment>
        `,
        );
    };
  }
  let cube,
    rt,
    previous = -Infinity,
    face = 0,
    lastHour = -1,
    previousCloud = 0;
  const center = new T.Vector3(),
    observer = new T.Vector3();
  function update(q, settings, scale, t, w) {
    const enabled = settings.reflections &&
      (settings.reflectionPixels || (scale >= 0.8 && !['balanced', 'low'].includes(settings.quality)));
    if (!enabled) {
      amount.value = 0;
      if (rt) {
        rt.dispose();
        rt = null;
        probe.value = null;
      }
      return;
    }
    const ultra = settings.quality === 'ultra';
    const size = settings.reflectionPixels ?? (ultra ? 256 : 128);
    observer.set(q.x, q.y + 1.55, q.z);
    const shift = observer.distanceTo(center);
    const reset =
      !rt ||
      rt.width !== size ||
      shift > 80 ||
      t < previous ||
      Math.abs(w.hour - lastHour) > 0.5 ||
      Math.abs(previousCloud - w.cloud) > 0.37;
    // Refresh faster at highway speeds to avoid costly full captures during a lap.
    const cadence = Math.min(ultra ? 0.052 : 0.105, 3.5 / Math.max(1, Math.abs(q.v || 0)));
    if (!reset && (t - previous < cadence || (face === 0 && shift < 1.2 && t - previous < 0.85))) return;
    if (!rt || rt.width !== size) {
      rt?.dispose();
      rt = new T.WebGLCubeRenderTarget(size, {
        type: gpu.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
        minFilter: T.LinearFilter,
        generateMipmaps: false,
      });
      cube = new T.CubeCamera(0.35, 1150, rt);
      cube.layers.set(1);
    }
    const auto = gpu.shadowMap.autoUpdate,
      old = gpu.getRenderTarget();
    // No sampling the active render target, even for the distant glass.
    probe.value = null;
    amount.value = 0;
    gpu.shadowMap.autoUpdate = false;
    try {
      if (reset || face === 0) {
        center.copy(observer);
        cube.position.copy(center);
        cube.updateMatrixWorld();
        lastHour = w.hour;
        previousCloud = w.cloud;
      }
      if (reset) {
        cube.update(gpu, scene);
        face = 0;
      } else {
        gpu.setRenderTarget(rt, face);
        gpu.render(scene, cube.children[face]);
        face = (face + 1) % 6;
      }
      previous = t;
    } finally {
      gpu.setRenderTarget(old);
      gpu.shadowMap.autoUpdate = auto;
      probe.value = rt.texture;
      amount.value = 1;
    }
  }
  return { bind, update };
}
