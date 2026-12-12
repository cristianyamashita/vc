// Compare the track with the uncut terrain. Only the player's choice and
// anchor are saved. The portals and inclines follow later terrain edits.
(() => {
  const { wrap } = Serra;
  const trainHeight = 4.5,
    tunnelHeight = 2 * trainHeight,
    threshold = 1.5;
  const smooth = THREE.MathUtils.smoothstep;
  function scan(track, index, rawHeight, choices) {
    const { path, length } = track;
    const n = path.length - 1,
      step = length / n;
    const heights = path.slice(0, n).map((p) => Math.max(0, rawHeight(p.x, p.z) + 0.47));
    const areas = [],
      tunnels = [],
      grade = new Float64Array(n);
    // Start in the lowest valley so a hill across the lap marker is a single section.
    let low = 0;
    for (let i = 1; i < n; i++) if (heights[i] < heights[low]) low = i;
    function runs(start, end, level, visit) {
      for (let i = start; i < end;) {
        if (heights[i % n] < level) {
          i++;
          continue;
        }
        const a = i;
        let peak = i;
        while (i < end && heights[i % n] >= level) {
          if (heights[i % n] > heights[peak % n]) peak = i;
          i++;
        }
        visit(a, i, peak);
      }
    }
    runs(low, low + n, threshold, (a, b, top) => {
      if ((b - a) * step < 4) return;
      const at = (top % n) / n,
        height = heights[top % n];
      const contains = (s) => wrap(s.at * n - a, n) < b - a;
      const choice = choices.find((s) => s.kind !== 'bridge' && contains(s));
      const bores = [];
      runs(a, b, 6.9, (first, last, peak) => {
        const span = (last - first) * step;
        if (heights[peak % n] < tunnelHeight || span < 5 || span > length - 10) return;
        const center = wrap((first + last - 1) / (2 * n), 1);
        bores.push({ track: index, kind: 'tunnel', at: center, length: span });
      });
      const mode = choice?.kind === 'climb' ? 'climb' : choice?.kind === 'tunnel' && bores.length ? 'tunnel' : 'cut';
      const area = {
        track: index,
        at,
        start: (a - 0.5) * step,
        length: (b - a) * step,
        height,
        choice,
        mode,
        bores,
        contains,
      };
      areas.push(area);
      if (mode === 'tunnel') tunnels.push(...bores);
      if (mode === 'climb') for (let i = a; i < b; i++) grade[i % n] = heights[i % n];
    });
    // Limit gradients in both directions and round the crest and the toes.
    // Unlike a viaduct, the entire ramp sits on an earth embankment.
    const climb = new Float64Array(n + 1);
    if (areas.some((a) => a.mode === 'climb')) {
      const rise = step * 0.2,
        span = Math.ceil(22 / step);
      // Compensate for the height lost to the smoothing kernel at a crest.
      for (let i = 0; i < n; i++) if (grade[i]) grade[i] += Math.min(grade[i] * 0.68, (rise * span) / 3);
      for (let i = 0; i < 2 * n; i++) grade[i % n] = Math.max(grade[i % n], grade[(i + n - 1) % n] - rise);
      for (let i = 2 * n; i > 0; i--) grade[(i - 1) % n] = Math.max(grade[(i - 1) % n], grade[i % n] - rise);
      for (let i = 0; i < n; i++) {
        for (let j = -span + 1; j < span; j++)
          climb[i] += (grade[(i + j + n) % n] * (span - Math.abs(j))) / (span * span);
      }
      climb[n] = climb[0];
    }
    track.areas = areas;
    track.climbAt = (d) => {
      const x = wrap(d, length) / step,
        i = Math.min(n - 1, Math.floor(x));
      return THREE.MathUtils.lerp(climb[i], climb[i + 1], x - i);
    };
    track.tunnels = tunnels;
    track.structures = [...track.bridges, ...tunnels];
    track.tunnelAt = (d) =>
      tunnels.find((s) => Math.abs(wrap(d - s.at * length + length / 2, length) - length / 2) <= s.length / 2);
    for (let i = 0; i <= n; i++) {
      const d = i * step,
        p = path[i];
      p.y = Math.max(track.bridgeAt(d), climb[i]);
      if (climb[i] > 0 && p.y === climb[i]) p.fillHeight = climb[i];
      const section = track.tunnelAt(d);
      if (section) {
        p.coverDepth = section.length / 2 - Math.abs(wrap(d - section.at * length + length / 2, length) - length / 2);
      }
    }
    track.elevation = (d) => Math.max(track.bridgeAt(d), track.climbAt(d));
  }

  // The crown rejoins the hillside at its surveyed height. Trim the first
  // few metres to the portal cornice rather than placing a hill on the track.
  function roof(raw, depth, side) {
    const foot = 1 - smooth(side, 3.1, 5.6);
    const lip = 7.88 - Math.max(0, side - 3.2) * 0.85;
    const natural = Math.max(raw, lip * foot);
    return THREE.MathUtils.lerp(Math.min(natural, lip), natural, smooth(depth, 0, 5));
  }
  Serra.relief = { scan, roof, tunnelHeight };
})();
