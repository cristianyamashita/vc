(() => {
  const { random, clamp } = Serra;
  const { t, $ } = RailUI;
  // The driver's head pivots inside the shell. Render its close geometry
  // separately so the landscape depth of field never blurs the instruments.
  function cab(renderer) {
    const T = THREE;
    const canvas = document.createElement('canvas'),
      surface = document.createElement('canvas'),
      cabin = new T.Scene(),
      lens = new T.PerspectiveCamera();
    let windshield, lastReading;
    let ctx, signature, scale, w, h, r, base, mid, top, edge, left, right, plateY;

    function path(fill, outline, weight = 1) {
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (outline) {
        ctx.lineWidth = weight;
        ctx.strokeStyle = outline;
        ctx.stroke();
      }
    }
    function box(x, y, a, b, round, fill, line, width) {
      ctx.beginPath();
      ctx.roundRect(x, y, a, b, round);
      path(fill, line, width);
    }
    function circle(x, y, r, fill, line, width) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      path(fill, line, width);
    }
    function stroke(x, y, u, v, tint, width) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      path(null, tint, width);
    }
    function shade(x, y, u, v, ...colors) {
      const grad = ctx.createLinearGradient(x, y, u, v);
      colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
      return grad;
    }
    function label(text, x, y, size, ink, maxWidth = w) {
      ctx.fillStyle = ink;
      ctx.font = 'bold ' + size + 'px Arial,sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y, maxWidth);
    }
    const metal = (x, y, r) =>
      shade(x - r, y - r, x + r, y + r, '#49534e', '#f3f0d9', '#52605d', '#252b2b', '#b5c3bb', '#384442');
    function bolt(x, y, r) {
      circle(x, y + 1, r * 1.12, '#0b0e10');
      circle(x, y, r, metal(x, y, r), '#131d21', 0.8);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(x * y) * 1.7);
      stroke(-r * 0.76, 0, r * 0.76, 0, '#dae2ce', r * 0.44);
      stroke(-r * 0.76, 0.4, r * 0.76, 0.4, '#192121', r * 0.33);
      ctx.restore();
    }
    const rad = (f) => Math.PI * (0.76 + 1.48 * f);
    function gauge(x, speed) {
      const ink = speed ? '#242e2e' : '#edeedb';
      circle(x, mid + 2, r * 1.08, '#091011');
      circle(x, mid, r * 1.035, metal(x, mid, r), '#101b1c', 1.7);
      circle(x, mid, r * 0.957, '#05090a');
      const paper = ctx.createRadialGradient(x, mid, r * 0.43, x, mid, r * 0.956);
      const shades = speed
        ? ['#f9f4df', '#eae8dc', '#c2c0ae', '#4c504a']
        : ['#171c1c', '#232829', '#15181a', '#030507'];
      [0, 0.64, 0.88, 1].forEach((s, i) => paper.addColorStop(s, shades[i]));
      circle(x, mid, r * 0.905, paper);
      const divisions = speed ? 80 : 50;
      for (let k = 0; k <= divisions; k++) {
        const f = k / divisions,
          a = rad(f),
          c = Math.cos(a),
          s = Math.sin(a);
        const length = k % 10 === 0 ? 0.72 : k % 5 === 0 ? 0.755 : 0.804;
        const red = f > 0.84;
        stroke(
          x + c * r * length,
          mid + s * r * length,
          x + c * r * 0.867,
          mid + s * r * 0.867,
          red ? '#d74b2c' : ink,
          k % 5 === 0 ? r * 0.021 : r * 0.009
        );
        if (k % 10 === 0)
          label(String(speed ? (k * scaleMax) / 80 : k / 5), x + c * r * 0.6, mid + s * r * 0.6, r * 0.122, ink);
      }
      label(speed ? 'km/h' : 'bar', x, mid + r * 0.3, r * 0.133, ink);
      if (r > 49) label(t(speed ? 'speed' : 'brake').toUpperCase(), x, mid - r * 0.215, r * 0.084, ink, r * 0.63);
      for (const s of [-1, 1]) bolt(x + s * r * 0.32, mid + r * 0.566, r * 0.033);
      // Glass reflection, kept below the needle for readability.
      ctx.beginPath();
      ctx.arc(x, mid, r * 0.867, Math.PI * 1.045, Math.PI * 1.88);
      ctx.quadraticCurveTo(x, mid + r * 0.1, x - 0.855 * r, mid - 0.12 * r);
      path('#e3fcff14');
    }
    function needle(x, fraction) {
      ctx.save();
      ctx.translate(x, mid);
      ctx.rotate(rad(clamp(fraction, 0, 1)));
      ctx.shadowColor = '#0007';
      ctx.shadowOffsetY = 1.5;
      ctx.shadowBlur = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, -r * 0.04);
      ctx.lineTo(r * 0.82, -0.7);
      ctx.lineTo(r * 0.82, 0.7);
      ctx.lineTo(-r * 0.24, r * 0.04);
      ctx.closePath();
      path('#e04721');
      circle(0, 0, r * 0.094, '#14191a');
      ctx.shadowColor = 'transparent';
      circle(0, 0, r * 0.063, metal(0, 0, 0.07 * r));
      ctx.restore();
    }
    function lamp(x, y, size, lit, tint) {
      circle(x, y, size * 1.4, '#0d1417', '#475354');
      circle(x, y, size * 1.22, metal(x, y, size));
      const glow = ctx.createRadialGradient(x, y - size * 0.3, 0, x, y, size);
      glow.addColorStop(0, lit ? '#fff6c8' : '#59635e');
      glow.addColorStop(0.56, lit ? tint : '#333c38');
      glow.addColorStop(1, '#14191b');
      ctx.save();
      if (lit) {
        ctx.shadowBlur = size;
        ctx.shadowColor = tint;
      }
      circle(x, y, size, glow, '#101619', 1);
      ctx.restore();
      circle(x - size * 0.28, y - size * 0.44, size * 0.19, '#ffffff9a');
    }
    let rainRate = 0,
      scaleMax = 160;
    function staticParts({ name, number }, time) {
      const rng = random(1372);
      const d = edge;
      const warm = time === 1 || time === 3;
      const frame = shade(0, 0, 0, base, '#192526', '#374447', '#172224', '#273335', '#0b1518');
      const tint = shade(0, 0, 0, base, warm ? '#c58f6236' : '#75a6ad26', '#f7f3d400', '#f4faf411');
      box(0, 0, w, base + r, 0, tint);
      for (let i = 0; i < (rainRate > 1 ? 680 : 260); i++) {
        let x = rng() * w,
          y = rng() * base;
        if (rainRate) circle(x, y, rng() * 2.25, '#a6b2aa33', '#ecead64d', 0.7);
        else if (i % 5 === 0) stroke(x, y, x + 10, y - 23, '#d9e7f008', 1);
      }
      // Window recess with bedding, outer lip and rubber gasket.
      function seal(pad) {
        const x = pad * d,
          y = pad * d * 0.86,
          curve = Math.min(w * 0.088, base * 0.112);
        const z = base + (0.29 - pad) * r * 0.41;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.moveTo(x + curve, y);
        ctx.lineTo(w - x - curve, y);
        ctx.quadraticCurveTo(w - x, y, w - x, y + curve);
        ctx.lineTo(w - x + d * 0.19, z - curve * 0.38);
        ctx.quadraticCurveTo(w - x + d * 0.19, z, w - x - curve * 0.4, z);
        ctx.lineTo(w * 0.76, z);
        ctx.bezierCurveTo(w * 0.694, z, w * 0.72, z + 0.77 * r, w * 0.65, z + 0.77 * r);
        ctx.lineTo(w * 0.35, z + 0.77 * r);
        ctx.bezierCurveTo(w * 0.28, z + 0.77 * r, w * 0.306, z, w * 0.24, z);
        ctx.lineTo(x + curve * 0.4, z);
        ctx.quadraticCurveTo(x - d * 0.19, z, x - d * 0.19, z - curve * 0.38);
        ctx.lineTo(x, y + curve);
        ctx.quadraticCurveTo(x, y, x + curve, y);
        ctx.closePath();
      }
      const seals = ['#0b1011', '#1c292b', '#080d0f', '#4d5957', '#0e1414', '#667370', '#263436', frame];
      seals.forEach((fill, i) => {
        seal(1 - i * 0.098);
        ctx.fillStyle = fill;
        ctx.fill('evenodd');
      });
      const dash = shade(0, base, 0, h, '#526461', '#304143', '#1c2729', '#0e1617');
      ctx.save();
      seal(0.26);
      ctx.clip('evenodd');
      box(0, base - 0.01 * r, w, h, 0, dash);
      for (let i = 0; i < w * (h - base) * 0.043; i++) {
        ctx.fillStyle = rng() > 0.5 ? '#eef8d61b' : '#0205041c';
        ctx.fillRect(rng() * w, base + rng() * (h - base), rng() * 1.4, rng() * 1.5);
      }
      ctx.restore();
      for (let i = 1; i <= 6; i++) {
        const y = (base * i) / 6.7;
        bolt(d * 0.43 - (0.16 * d * i) / 6, y, d * 0.095);
        bolt(w - d * 0.43 + (0.16 * d * i) / 6, y, d * 0.095);
      }
      for (let i = 0; i < 5; i++) bolt(w * (0.08 + 0.21 * i), d * 0.31, d * 0.079);
      for (const s of [-1, 1]) {
        const x = s < 0 ? left : right;
        const width = Math.min(r * 3.39, w * 0.283);
        const center = x - s * 0.27 * r;
        box(
          center - width * 0.5,
          mid - r * 1.21,
          width,
          r * 2.46,
          r * 0.15,
          shade(0, base, 0, mid + r, '#334746', '#1b292a', '#111918'),
          '#0a1112',
          2.5
        );
        box(center - width * 0.5 + 2, mid - r * 1.21 + 2, width - 4, r * 2.46 - 4, r * 0.146, null, '#687571', 0.9);
        for (const j of [-1, 1])
          for (const k of [-1, 1]) bolt(center + j * (width * 0.5 - r * 0.14), mid + k * r * 1.07, r * 0.06);
        for (let j = 0; j < 15; j++) {
          const v = x + (j - 7) * r * 0.13;
          box(v - r * 0.04, base + r * 0.105, r * 0.074, r * 0.14, r * 0.031, '#080e0e', '#465451', 0.5);
        }
        gauge(x, s < 0);
      }
      const length = Math.min(w * 0.315, 4.3 * r);
      box(
        (w - length) / 2,
        plateY - 0.47 * r,
        length,
        0.94 * r,
        r * 0.1,
        metal(w * 0.5, plateY, r * 1.5),
        '#04090a',
        2
      );
      box((w - length) / 2 + 3, plateY - 0.47 * r + 3, length - 6, 0.94 * r - 6, r * 0.066, '#101b1b');
      label(name, w * 0.5, plateY - 0.083 * r, 0.305 * r, '#f1e5c4', length * 0.8);
      label('S E R R A   •   ' + number, w * 0.5, plateY + 0.212 * r, r * 0.121, '#c5c9b6', length * 0.8);
      for (const s of [-1, 1]) bolt(w * 0.5 + s * (length / 2 - r * 0.146), plateY, 0.057 * r);
      if (time === 2) box(0, 0, w, h, 0, '#00112340');
    }
    function wiper(s, angle) {
      const x = s < 0 ? edge * 1.6 : w - edge * 1.6;
      const width = Math.min(w * 0.32, base * 0.56);
      ctx.save();
      ctx.translate(x, base + 0.14 * r);
      ctx.rotate(s * (0.118 - angle * 0.92));
      const m = clamp(w / 1000, 0.58, 1.22);
      for (const dx of [-3, 5]) {
        stroke(dx * m, 0, dx * m, -width * 0.61, '#090e0f', 4 * m);
        stroke((dx + 1) * m, 0, (dx + 1) * m, -width * 0.61, '#516061', m);
      }
      ctx.translate(0, -width * 0.61);
      ctx.rotate(-s * (angle * 0.49 + 0.035));
      stroke(0, -width * 0.433, 0, width * 0.393, '#0a1010', 6 * m);
      stroke(m, -width * 0.425, m, width * 0.39, '#475152', m);
      for (const j of [-1, 1]) stroke(8 * m, 0, 0, j * width * 0.294, '#121818', 4 * m);
      box(-4 * m, -10 * m, 16 * m, 20 * m, 2, '#131e20');
      bolt(4 * m, 0, 3 * m);
      ctx.restore();
    }
    function sidePanel(time, model) {
      const panel = document.createElement('canvas');
      panel.width = 1536;
      panel.height = 1024;
      ctx = panel.getContext('2d');
      const trim = time === 2 ? '#141e25' : '#314344';
      const enamel = shade(0, 0, 0, 1024, '#10191b', trim, '#435353', trim, '#0a1214');
      box(0, 0, 1536, 1024, 0, enamel);
      for (const [x, width] of [
        [42, 710],
        [784, 696],
      ]) {
        for (const [k, ink] of ['#101819', '#65716a', '#243334', '#070d0e', '#515955', '#101616'].entries())
          box(x + k * 5, 114 + k * 5, width - k * 10, 518 - k * 10, 54 - k * 5, ink);
        ctx.globalCompositeOperation = 'destination-out';
        box(x + 30, 144, width - 60, 458, 24, '#000');
        ctx.globalCompositeOperation = 'source-over';
        box(x + 30, 144, width - 60, 458, 24, shade(0, 85, 0, 672, '#91bbca27', '#ffffff02', '#87afbe1c'));
        for (let j = 0; j < 5; j++) bolt(x + 42 + ((width - 84) * j) / 4, 34, 6);
        if (rainRate) {
          const rng = random(81);
          for (let j = 0; j < 120; j++)
            circle(x + 40 + rng() * (width - 80), 154 + rng() * 432, rng() * 3, '#a6b2aa44', '#ecead658', 1);
        }
        box(x, 642, width, 22, 5, shade(0, 642, 0, 664, '#75817b', '#212d2e', '#0b1213'));
        box(x, 755, width, 226, 18, enamel, '#131f22', 5);
        for (const i of [x + 19, x + width - 19]) for (const j of [774, 961]) bolt(i, j, 7);
      }
      for (let i = 0; i < 23; i++) box(145 + i * 22, 811, 9, 105, 4, '#0a1314', '#495652', 2);
      box(979, 802, 316, 127, 12, metal(950, 863, 180));
      box(984, 807, 306, 117, 10, '#101c1f');
      label(model.name, 1137, 852, 44, '#ebdfbf', 237);
      label('S E R R A   •   ' + model.number, 1137, 894, 19, '#dfded2', 295);
      for (const x of [999, 1275]) bolt(x, 865, 7);
      return panel;
    }
    function assemble(camera, model, time) {
      while (cabin.children.length) Serra.dispose(cabin.children[0]);
      // Match the offset frustum at the neutral angle, even with the HUD hidden.
      const unit = (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2))) / h;
      const front = (w * unit) / 2;
      // On portrait screens leave space between the seat and the side glass.
      const half = front < 0.5 ? 0.68 : front;
      const ceiling = (h / 2 - camera.view.offsetY) * unit;
      const floor = ceiling - h * unit;
      function plane(image, width, height, x, y, z, angle) {
        const map = new T.CanvasTexture(image);
        map.colorSpace = T.SRGBColorSpace;
        map.generateMipmaps = false;
        map.minFilter = T.LinearFilter;
        const panel = new T.Mesh(
          new T.PlaneGeometry(width, height),
          new T.MeshBasicMaterial({ map, transparent: true })
        );
        panel.position.set(x, y, z);
        panel.rotation.y = angle;
        cabin.add(panel);
        return map;
      }
      windshield = plane(canvas, front * 2, h * unit, 0, (ceiling + floor) / 2, -1, 0);
      const walls = new Serra.Batch();
      const depth = 2.65;
      const side = sidePanel(time, model);
      const metal = 0x3b4c4d,
        dark = 0x152123;
      for (const s of [-1, 1]) {
        if (half > front) {
          const width = half - front;
          const pane = document.createElement('canvas');
          pane.width = 480;
          pane.height = 1024;
          ctx = pane.getContext('2d');
          box(0, 0, 480, 1024, 0, shade(0, 0, 0, 1024, '#152426', '#344442', '#0a1215'));
          for (const [k, c] of ['#121919', '#616d65', '#091010', '#344042', '#121819'].entries())
            box(16 + 5 * k, 39 + 5 * k, 448 - 10 * k, 660 - 10 * k, 34 - 4 * k, c);
          ctx.globalCompositeOperation = 'destination-out';
          box(41, 64, 398, 610, 16, '#000');
          ctx.globalCompositeOperation = 'source-over';
          box(41, 64, 398, 610, 16, '#c9e1de12');
          for (const x of [27, 453]) for (const y of [26, 363, 710, 968]) bolt(x, y, 6);
          for (let j = 0; j < 21; j++) box(73 + j * 16, 776, 8, 114, 4, '#0c1212', '#59605c');
          plane(pane, width + 0.001, h * unit, s * (front + width / 2), (ceiling + floor) / 2, -1, 0);
        }
        plane(side, depth, h * unit, s * half, (ceiling + floor) / 2, depth / 2 - 1, (-s * Math.PI) / 2);
        walls.box(s * (half - 0.009), 0, -0.986, 0.028, 1.7, 0.038, metal);
        walls.box(s * (half - 0.014), ceiling - 0.658 * h * unit, 0.325, 0.036, 0.023, depth, metal);
        walls.box(s * (half - 0.008), ceiling + 0.034, 0.325, 0.036, 0.076, depth, dark);
        for (const z of [-0.904, 0.911]) {
          const v = (x, y) => Serra.vec(s * (half - x), y, z);
          walls.rod(v(0.04, floor + 0.11), v(0.04, floor + 0.37), 0.009, 0xbdab7b, 14);
          for (const y of [floor + 0.11, floor + 0.37]) {
            walls.rod(v(0, y), v(0.046, y), 0.013, metal, 12);
            walls.rod(v(0, y), v(0.008, y), 0.027, dark, 16);
          }
        }
      }
      walls.box(0, ceiling + 0.19, 0.32, 2 * half + 0.1, 0.03, depth + 0.12, metal);
      walls.box(0, floor - 0.15, 0.32, 2 * half + 0.1, 0.03, depth + 0.12, dark);
      walls.box(0, 0, 1.65, 2 * half + 0.1, 2, 0.04, dark);
      walls.box(0, ceiling + 0.095, -1, 2 * half + 0.07, 0.19, 0.04, dark);
      walls.box(0, floor - 0.09, -1, 2 * half + 0.07, 0.18, 0.04, metal);
      for (const s of [-1, 1]) {
        walls.box(s * half, ceiling + 0.09, 0.32, 0.018, 0.18, depth, metal);
        walls.box(s * half, floor - 0.09, 0.32, 0.018, 0.18, depth, metal);
      }
      for (let i = 0; i < 12; i++) walls.box(0, ceiling + 0.16, i * 0.22 - 0.94, half * 2, 0.045, 0.021, dark);
      const frame = walls.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.24 }));
      cabin.add(frame, new T.HemisphereLight(0xfaf8ed, 0x9fa7b3, time === 2 ? 0.8 : 1.7));
      const key = new T.DirectionalLight(time === 3 ? 0xffd1ad : 0xffffff, time === 2 ? 0.55 : 2);
      key.position.set(0, 2, -3);
      cabin.add(key);
    }
    return (camera, look, tr, time, seconds, weather) => {
      const model = Serra.fleet[tr.model];
      scaleMax = model.max > 160 ? 320 : 160;
      rainRate = weather === 'heavy' ? 1.8 : weather === 'rain' ? 1 : 0;
      const safeBottom = $('hud').hidden ? 10 : $('hud').offsetHeight + Math.min(24, innerHeight * 0.025);
      const width = $('world').clientWidth,
        height = $('world').clientHeight;
      const key = [
        width,
        height,
        safeBottom,
        document.documentElement.lang,
        model.name,
        weather,
        time,
        camera.view.offsetY,
      ].join('-');
      if (key !== signature) {
        signature = key;
        w = width;
        h = height;
        scale = Math.min(devicePixelRatio, 2);
        canvas.width = surface.width = Math.round(w * scale);
        canvas.height = surface.height = Math.round(h * scale);
        top = Math.max(100, h - safeBottom);
        edge = Math.min(w * 0.058, top * 0.065);
        r = Math.min(w * 0.076, top * 0.089);

        base = top - 2.84 * r;
        mid = base + 1.54 * r;
        left = Math.min(w * 0.152, r * 2.1);
        right = w - left;
        plateY = base + r * 1.78;
        ctx = surface.getContext('2d');
        ctx.scale(scale, scale);
        staticParts(model, time);
        assemble(camera, model, time);
        lastReading = null;
      }
      const reading = [tr.speed.toFixed(1), tr.brake, tr.direction, tr.lit, rainRate ? seconds : 0].join('/');
      if (reading !== lastReading) {
        lastReading = reading;
        ctx = canvas.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(surface, 0, 0);
        ctx.scale(scale, scale);
        const angle = rainRate ? 0.5 - 0.5 * Math.cos(seconds * 3.52 * rainRate) : 0;
        for (const s of [-1, 1]) wiper(s, angle);
        needle(left, tr.speed / scaleMax);
        needle(right, tr.brake / 100);
        for (const s of [-1, 1]) {
          const x = s < 0 ? left : right;
          const dx = 1.38 * r;
          lamp(x - s * dx, mid - 0.32 * r, r * 0.12, s < 0 ? tr.lit : tr.brake > 0, s < 0 ? '#66e79a' : '#f8993c');
          lamp(
            x - s * dx,
            mid + 0.32 * r,
            r * 0.12,
            s < 0 ? tr.speed > 0 : tr.direction < 0,
            s < 0 ? '#72d3df' : '#fa5738'
          );
        }
        windshield.needsUpdate = true;
      }
      lens.copy(camera);
      lens.position.set(0, 0, 0);
      lens.near = 0.01;
      lens.far = 6;
      lens.rotation.set(look.pitch, -look.yaw, 0, 'YXZ');
      lens.updateProjectionMatrix();
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(cabin, lens);
      renderer.autoClear = true;
    };
  }
  Serra.cab = cab;
})();
