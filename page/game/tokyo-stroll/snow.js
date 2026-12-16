// Snow is shaded on the original surfaces so curbs, slopes, shadows and
// street lights still work, and neither the water nor the camera gets a tint.
Tokyo.snowpack = (lighting, lamps) => {
  const { T, offset, distance } = Tokyo;
  const depth = { value: 0 };
  const centre = new T.Vector2();
  const span = 32;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const tracks = new T.CanvasTexture(canvas);
  tracks.flipY = false;
  tracks.generateMipmaps = false;
  tracks.minFilter = T.LinearFilter;
  const bridge = Tokyo.bridge.point(0, 0);
  const axis = Tokyo.bridge.point(1, 0);
  const uniforms = {
    snowDepth: depth,
    snowNight: lighting.night,
    snowGrain: { value: Serra.turf.map },
    snowTracks: { value: tracks },
    snowCentre: { value: centre },
    bridgeOrigin: { value: new T.Vector2(bridge.x, bridge.z) },
    bridgeAxis: { value: new T.Vector2(axis.x - bridge.x, axis.z - bridge.z) },
  };

  function cover(material, exposure = '1.') {
    const compile = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + '-snow-' + exposure;
    material.onBeforeCompile = (s, renderer) => {
      compile.call(material, s, renderer);
      lamps.shade(s, 'snowPoint.xyz');
      Object.assign(s.uniforms, uniforms);
      s.vertexShader =
        'varying vec4 snowPoint;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
         #ifdef USE_INSTANCING
           snowPoint=vec4((modelMatrix*instanceMatrix*vec4(position,1.)).xyz, normalize(mat3(modelMatrix*instanceMatrix)*normal).y);
         #else
           snowPoint=vec4((modelMatrix*vec4(position,1.)).xyz, (mat3(modelMatrix)*normal).y);
         #endif`,
        );
      s.fragmentShader =
        `
        varying vec4 snowPoint;
        uniform float snowDepth,snowNight;
        uniform vec2 snowCentre,bridgeOrigin,bridgeAxis;
        uniform sampler2D snowGrain,snowTracks;
      ` +
        s.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `
        vec3 smoothNormal=normal;
        #include <normal_fragment_maps>
        float snowExposure=${exposure};
        if(snowDepth>0. && snowExposure>0.){
          vec2 p=snowPoint.xz;
          // The road under Route 315 is sheltered. The deck above it is open.
          if(snowPoint.y<.4){
            vec2 d=p-bridgeOrigin;
            vec2 tunnel=abs(vec2(dot(d,bridgeAxis),dot(d,vec2(-bridgeAxis.y,bridgeAxis.x))));
            if(tunnel.x<6.1) snowExposure*=smoothstep(7.,12.5,tunnel.y);
          }
          // The field texture contains tiling noise at several scales.
          float drift=texture2D(snowGrain,p*.041).g-.70;
          float crystals=texture2D(snowGrain,p*.38).g-.70;
          float relief=clamp(drift*.87+crystals*.46,-.27,.23);
          float layer=snowExposure*clamp(snowDepth+relief*.57,0.,1.);
          vec2 uv=(p-snowCentre)/${span.toFixed(1)}+.5;
          float trail=texture2D(snowTracks,uv).r*(1.-smoothstep(.38,.5,max(abs(uv.x-.5),abs(uv.y-.5))));
          float powder=(1.+relief)*(1.-.78*smoothstep(.04,1.,trail));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.18,1.21,1.23)*powder,layer);
          totalEmissiveRadiance+=vec3(1.,1.02,1.08)*powder*layer*mix(.122,.029,snowNight);
          normal=normalize(mix(normal,smoothNormal,.86*layer));
        }
        `,
        );
    };
  }
  // The same batch can contain paving, stairs, road paint and vertical walls.
  function details(top) {
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    cover(material, `snowPoint.w > .94 && snowPoint.y < ${top.toFixed(2)} ? (snowPoint.y < .06 ? .55 : .93) : 0.`);
    return material;
  }

  // One small rolling impression map follows the player. Stamp positions
  // are in metres, independent of camera rotation and display resolution.
  const previous = new Map();
  const scale = canvas.width / span;
  let ctx,
    elapsed = 0;
  function clear() {
    depth.value = 0;
    previous.clear();
  }
  function footprint(position, angle, travel) {
    const step = Math.floor(travel / 0.62);
    if (previous.get(position) === step) return;
    const foot = offset(position, angle, 0, step % 2 ? 0.105 : -0.105);
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.z, 0.079, 0.163, angle, 0, 2 * Math.PI);
    ctx.fill();
    previous.set(position, step);
  }
  function advance(dt, { player, cars, people }) {
    if (!depth.value) {
      ctx = canvas.getContext('2d', { alpha: false });
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      centre.set(Math.round(player.x), Math.round(player.z));
      depth.value = 0.78;
      elapsed = 0.1;
    }
    depth.value = Math.min(1, depth.value + dt * 0.055);
    elapsed += dt;
    if (elapsed < 0.08) return;
    ctx.resetTransform();
    const dx = centre.x - Math.round(player.x),
      dz = centre.y - Math.round(player.z);
    const shift = Math.max(Math.abs(dx), Math.abs(dz));
    if (shift >= 5) {
      if (shift >= span) {
        // A map jump can also respawn traffic. Never join the two locations.
        previous.clear();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      } else {
        ctx.globalCompositeOperation = 'copy';
        ctx.drawImage(canvas, dx * scale, dz * scale);
        ctx.globalCompositeOperation = 'source-over';
      }
      centre.set(Math.round(player.x), Math.round(player.z));
    }
    ctx.fillStyle = 'rgba(0,0,0,' + (1 - Math.exp(-elapsed * 0.16)) + ')';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    elapsed = 0;
    ctx.setTransform(scale, 0, 0, scale, (span / 2 - centre.x) * scale, (span / 2 - centre.y) * scale);
    ctx.strokeStyle = '#cecece';
    ctx.lineWidth = 0.24;
    ctx.lineCap = 'round';
    for (const car of cars) {
      if (car !== player.car && (!car.g.visible || car.parked || distance(car, player) > 30)) {
        previous.delete(car);
        continue;
      }
      const last = previous.get(car);
      const movement = last ? distance(car, last) : Infinity;
      if (movement < 0.04) continue;
      if (movement < 5) {
        ctx.beginPath();
        for (const side of Tokyo.twoWheels(car) ? [0] : [-0.73, 0.73]) {
          const a = offset(last, last.angle, 0, side),
            b = offset(car, car.angle, 0, side);
          ctx.moveTo(a.x, a.z);
          ctx.lineTo(b.x, b.z);
        }
        ctx.stroke();
      }
      previous.set(car, { x: car.x, z: car.z, angle: car.angle });
    }
    ctx.fillStyle = '#fff';
    if (!player.car) footprint(player, player.angle, player.walk);
    for (const { root, travel } of people)
      if (root.visible && distance(player, root.position) < 25)
        footprint(root.position, Math.PI / 2 - root.rotation.y, travel);
    tracks.needsUpdate = true;
  }
  return { cover, details, groundDetails: details(0.32), advance, clear };
};
