'use strict';

const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const turn = Math.PI / 2;
function rotated(point, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return { x: point.x * c - point.y * s, y: point.x * s + point.y * c };
}
function mix(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// Coordinates are in row heights, relative to the center of the picture.
// A shared edge is traversed backwards by the neighboring piece.
function cutPieces(cols, rows, width) {
  function edge(x, y, dx, dy, seed, flat) {
    const a = [x, y],
      b = [x + dx, y + dy];
    if (flat) return [a, b];
    const noise = (k) => Math.sin(seed * k * 13.745 + k * 23.15);
    const mid = 0.5 + 0.07 * noise(2);
    const depth = Math.sign(noise(1)) * Math.min(width, 1) * (1 + 0.07 * noise(3));
    const p = (u, v) => [x + dx * u - Math.sign(dy) * v * depth, y + dy * u + Math.sign(dx) * v * depth];
    return [
      a,
      p(0.16, 0.013),
      p(mid - 0.05, -0.075),
      p(mid - 0.073, 0.015),
      p(mid - 0.081, 0.051),
      p(mid - 0.152, 0.074),
      p(mid - 0.133, 0.16),
      p(mid - 0.11, 0.279),
      p(mid + 0.11, 0.272),
      p(mid + 0.132, 0.157),
      p(mid + 0.15, 0.074),
      p(mid + 0.077, 0.05),
      p(mid + 0.072, 0.014),
      p(mid + 0.052, -0.07),
      p(0.83, 0.018),
      b,
    ];
  }
  const h = [],
    v = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const x = (i - cols / 2) * width,
        y = j - rows / 2,
        k = j * (cols + 1) + i;
      h.push(edge(x, y, width, 0, k, !j || j === rows));
      v.push(edge(x, y, 0, 1, k + 321, !i || i === cols));
    }
  }
  return Array.from({ length: cols * rows }, (_, id) => {
    const i = id % cols,
      j = Math.floor(id / cols),
      k = j * (cols + 1) + i;
    const path = new Path2D();
    path.moveTo(...h[k][0]);
    const edges = [h[k], v[k + 1], h[k + cols + 1].slice().reverse(), v[k].slice().reverse()];
    for (const pts of edges) {
      if (pts.length === 2) path.lineTo(...pts[1]);
      else for (let n = 1; n < pts.length; n += 3) path.bezierCurveTo(...pts[n], ...pts[n + 1], ...pts[n + 2]);
    }
    path.closePath();
    const neighbors = [];
    if (i) neighbors.push(id - 1);
    if (i < cols - 1) neighbors.push(id + 1);
    if (j) neighbors.push(id - cols);
    if (j < rows - 1) neighbors.push(id + cols);
    return {
      id,
      path,
      edges,
      x: (i + 0.5 - cols / 2) * width,
      y: j + 0.5 - rows / 2,
      neighbors,
      edge: neighbors.length < 4,
    };
  });
}

class Puzzle {
  constructor(canvas, changed, sound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.changed = changed;
    this.sound = sound;
    this.pointers = new Map();
    this.bind();
    new ResizeObserver(() => this.resize()).observe(canvas);
  }
  enable3D() {
    if (window.THREE) {
      try {
        this.studio = new PostcardStudio(document.getElementById('scene'), this);
      } catch (error) {
        console.warn('3D unavailable', error);
      }
    }
  }
  setup(image, size, level, preview, tilted, save) {
    this.cancel();
    this.image = image;
    this.level = level;
    this.preview = preview;
    this.tilted = tilted;
    this.guide = save?.guide ?? level === 'easy';
    this.edges = false;
    this.selected = null;
    this.flash = this.motion = null;
    const aspect = clamp(image.naturalWidth / image.naturalHeight, 0.65, 1.55);
    let rows = Math.round(Math.sqrt(size / 1.5));
    let cols = size / rows;
    if (aspect < 1) [cols, rows] = [rows, cols];
    this.w = rows * aspect;
    this.h = rows;
    this.pw = this.w / cols;
    this.pieces = cutPieces(cols, rows, this.pw);
    const crop = Math.max(this.w / image.naturalWidth, this.h / image.naturalHeight);
    this.iw = image.naturalWidth * crop;
    this.ih = image.naturalHeight * crop;
    this.locked = save?.locked.slice() ?? [];
    this.groups = save ? structuredClone(save.groups) : [];
    this.resize();
    if (preview) {
      const holes = [cols, size - 2, Math.floor(rows * 0.4) * cols + cols - 1];
      if (size >= 24) holes[0] = cols * Math.floor(rows * 0.6) + 1;
      if (size >= 54) holes[1] = size - cols - 2;
      this.locked = this.pieces.map((p) => p.id).filter((id) => !holes.includes(id));
      this.groups = holes.map((id, i) => this.makeGroup(id, this.slots[i], [-0.22, 0.19, 0.26][i]));
    } else if (!save) {
      const ids = mix(this.pieces.map((p) => p.id));
      this.groups = ids.map((id, i) =>
        this.makeGroup(id, this.slots[i], level === 'expert' ? Math.floor(Math.random() * 4) * turn : 0),
      );
      this.scatter(this.groups, true);
    }
    this.paint();
  }
  makeGroup(id, slot, angle) {
    const base = rotated(this.pieces[id], angle);
    return { ids: [id], x: slot.x - base.x, y: slot.y - base.y, angle };
  }
  export() {
    return { locked: this.locked.slice(), groups: structuredClone(this.groups), guide: this.guide };
  }
  resize() {
    if (!this.image) return;
    const { clientWidth: W, clientHeight: H } = this.canvas;
    if (!W || !H) return;
    this.cancel();
    this.W = W;
    this.H = H;
    this.dpr = Math.min(2.5, Math.max(1.5, devicePixelRatio));
    this.canvas.width = Math.round(W * this.dpr);
    this.canvas.height = Math.round(H * this.dpr);
    this.tilt = !this.studio && this.tilted ? (this.preview ? 0.31 : 0.37) : 0;
    this.depth = Math.max(W, H) * 1.6;
    this.canvas.style.transform = this.tilt
      ? 'perspective(' + this.depth + 'px) rotateX(' + this.tilt + 'rad)'
      : '';
    if (this.preview) {
      const side = W / H > (this.w / this.h) * 0.7;
      const margin = Math.max(1, this.pw);
      const maxW = W * (W <= 495 ? 0.91 : 0.82);
      this.scale = side
        ? Math.min(maxW / (this.w + 3.7 * margin), (H * 0.94) / this.h)
        : Math.min((W * 0.91) / this.w, (H * 0.91) / (this.h + 3.3 * margin));
      const u = this.w / 2 + margin * 1.06,
        v = this.h / 2 + margin * 0.95;
      this.slots = side
        ? [
            { x: -u, y: 0.18 * this.h },
            { x: u + 0.08, y: 0.26 * this.h },
            { x: u - 0.04, y: -0.24 * this.h },
          ]
        : [
            { x: -0.21 * this.w, y: -v },
            { x: 0.22 * this.w, y: v },
            { x: -0.19 * this.w, y: v },
          ];
      this.groups = this.groups.map((g, i) => this.makeGroup(g.ids[0], this.slots[i], g.angle));
    } else {
      this.layout(W * (this.tilt ? 0.91 : 0.98), H * 0.96);
      const stranded = this.groups.filter((group) => this.outside(group));
      // A change of orientation can leave pieces outside the visible area.
      const free = this.freeSlots(stranded);
      for (const group of stranded) {
        if (group.ids.length === 1 && free.length)
          Object.assign(group, this.makeGroup(group.ids[0], free.pop(), group.angle));
        else this.constrain(group);
      }
    }
    this.resetView();
  }
  resetView() {
    if (!this.image) return;
    this.view = { x: 0, y: 0, zoom: 1, yaw: 0, pitch: this.tilted ? (this.preview ? 0.86 : 0.32) : 0 };
    if (this.studio) {
      this.studio.prepare();
      this.studio.aim();
      document.getElementById('tilt').setAttribute('aria-pressed', this.view.pitch > 0);
    }
    this.paint();
  }
  // Find the largest board that still leaves a slot for every loose piece.
  layout(width, height) {
    const pitch = Math.max(1, this.pw) * 1.48;
    const measure = (scale) => {
      const w = width / scale,
        h = height / scale;
      const sx = Math.floor((w - this.w - 0.4) / (2 * pitch));
      const sy = Math.floor((h - this.h - 0.4) / (2 * pitch));
      const across = Math.floor(w / pitch);
      const down = Math.floor(h / pitch) - 2 * sy;
      return { w, h, sx, sy, across, down };
    };
    let low = 0,
      high = Math.min(width / (this.w + 0.4), height / (this.h + 0.4));
    for (let i = 0; i < 18; i++) {
      const scale = (low + high) / 2;
      const { sx, sy, across, down } = measure(scale);
      if (2 * (across * sy + down * sx) >= this.pieces.length) low = scale;
      else high = scale;
    }
    this.scale = low;
    const { w, h, sx, sy, across, down } = measure(low);
    this.slots = [];
    for (const sign of [-1, 1]) {
      for (let i = 0; i < sx; i++)
        for (let j = 0; j < down; j++) {
          this.slots.push({ x: sign * (w / 2 - (i + 0.5) * pitch), y: (j + 0.5 - down / 2) * pitch });
        }
      for (let i = 0; i < sy; i++)
        for (let j = 0; j < across; j++) {
          this.slots.push({ x: (j + 0.5 - across / 2) * pitch, y: sign * (h / 2 - (i + 0.5) * pitch) });
        }
    }
    mix(this.slots);
  }
  center(group, id) {
    const p = rotated(this.pieces[id], group.angle);
    return { x: group.x + p.x, y: group.y + p.y };
  }
  bounds(group) {
    const centers = group.ids.map((id) => this.center(group, id));
    const dx =
      Math.min(
        (this.W * (this.tilt ? 0.46 : 0.49)) / this.scale,
        this.studio && this.preview ? this.studio.tw / 2 : Infinity,
      ) -
      0.55 * this.pw;
    const dy =
      Math.min((this.H * 0.49) / this.scale, this.studio && this.preview ? this.studio.th / 2 : Infinity) - 0.55;
    return {
      left: -dx - Math.min(...centers.map((p) => p.x)),
      right: dx - Math.max(...centers.map((p) => p.x)),
      top: -dy - Math.min(...centers.map((p) => p.y)),
      bottom: dy - Math.max(...centers.map((p) => p.y)),
    };
  }
  outside(group) {
    const { left, right, top, bottom } = this.bounds(group);
    return left > 0.05 || right < -0.05 || top > 0.05 || bottom < -0.05;
  }
  constrain(group) {
    const { left, right, top, bottom } = this.bounds(group);
    group.x += clamp(0, left, right);
    group.y += clamp(0, top, bottom);
  }
  freeSlots(skip) {
    const occupied = this.groups
      .filter((g) => !skip.includes(g))
      .flatMap((g) => g.ids.map((id) => this.center(g, id)));
    return mix(this.slots.filter((s) => occupied.every((c) => Math.hypot(s.x - c.x, s.y - c.y) > 0.97)));
  }
  visible(group) {
    return !this.edges || group.ids.some((id) => this.pieces[id].edge);
  }
  // Only the visual positions interpolate. Saving always records the final layout.
  scatter(groups, fromBoard) {
    if (this.reduceMotion.matches) return;
    const origins = new Map(groups.map((g) => [g, fromBoard ? this.pieces[g.ids[0]] : this.center(g, g.ids[0])]));
    this.motion = { origins, start: performance.now() };
  }
  shuffle() {
    this.cancel();
    const singles = this.groups.filter((g) => g.ids.length === 1 && this.visible(g));
    this.scatter(singles, false);
    const free = this.freeSlots(singles);
    for (const g of singles) {
      if (!free.length) break;
      Object.assign(g, this.makeGroup(g.ids[0], free.pop(), g.angle));
    }
    this.zoom(1);
    this.changed();
  }
  paint() {
    if (!this.image || !this.W) return;
    if (!this.frame)
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        this.draw();
      });
  }
  draw() {
    if (this.studio) return this.studio.draw();
    const ctx = this.ctx,
      view = this.view;
    const s = this.scale * view.zoom,
      px = 1 / s;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);
    ctx.translate(this.W / 2 + view.x, this.H / 2 + view.y);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    const picture = () => ctx.drawImage(this.image, -this.iw / 2, -this.ih / 2, this.iw, this.ih);
    const shadow = (blur, offset) => {
      ctx.shadowColor = '#041513b3';
      ctx.shadowBlur = blur * this.dpr;
      ctx.shadowOffsetX = offset * 0.35 * this.dpr;
      ctx.shadowOffsetY = offset * this.dpr;
    };
    if (!this.preview) {
      ctx.save();
      const pad = Math.max(px * 3, 0.075);
      shadow(10, 4);
      ctx.fillStyle = '#e9dec5';
      ctx.fillRect(-this.w / 2 - pad, -this.h / 2 - pad, this.w + 2 * pad, this.h + 2 * pad);
      ctx.shadowColor = 'transparent';
      ctx.beginPath();
      ctx.rect(-this.w / 2, -this.h / 2, this.w, this.h);
      ctx.clip();
      ctx.fillStyle = '#cfc6b1';
      ctx.fill();
      if (this.guide) {
        ctx.globalAlpha = 0.36;
        picture();
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = '#38322457';
      ctx.lineWidth = px * 2;
      ctx.stroke();
      if (this.level !== 'expert' || this.guide) {
        ctx.strokeStyle = '#41332240';
        ctx.lineWidth = 0.75 * px;
        for (const p of this.pieces) ctx.stroke(p.path);
      }
      ctx.restore();
    }
    const pieceLayer = (ids, raised, highlight) => {
      const path = new Path2D();
      for (const id of ids) path.addPath(this.pieces[id].path);
      const depth = Math.max(1.8, Math.min(4.5, 0.035 * s));
      ctx.save();
      if (highlight) {
        ctx.strokeStyle = '#ffdf86';
        ctx.lineWidth = 5 * px;
        ctx.stroke(path);
      }
      ctx.save();
      ctx.translate(0, depth * px);
      if (raised) shadow(14, 10);
      else if (this.preview || ids !== this.locked) shadow(5, 3);
      ctx.fillStyle = '#77522c';
      ctx.fill(path);
      ctx.shadowColor = 'transparent';
      ctx.translate(0, -depth * px * 0.52);
      ctx.fillStyle = '#cca676';
      ctx.fill(path);
      ctx.restore();
      ctx.clip(path);
      picture();
      // Opposing highlights and dark bevels keep the cuts visible over both sky and shadows.
      for (const id of ids) {
        const seam = this.pieces[id].path;
        ctx.save();
        ctx.clip(seam);
        ctx.lineWidth = 1.4 * px;
        ctx.translate(0.44 * px, 0.58 * px);
        ctx.strokeStyle = '#fff9daac';
        ctx.stroke(seam);
        ctx.translate(-0.9 * px, -1.16 * px);
        ctx.strokeStyle = '#261509a3';
        ctx.stroke(seam);
        ctx.restore();
      }
      ctx.strokeStyle = '#321c0d87';
      ctx.lineWidth = px * 0.72;
      ctx.stroke(path);
      ctx.restore();
    };
    if (this.locked.length) pieceLayer(this.locked, false, false);
    const now = performance.now();
    if (this.flash) {
      const amount = 1 - (now - this.flash.start) / 380;
      if (amount > 0) {
        ctx.save();
        ctx.globalAlpha = amount;
        ctx.lineWidth = 3 * px;
        ctx.strokeStyle = '#ffdd7a';
        ctx.fillStyle = '#ffe8a559';
        for (const id of this.flash.ids) {
          ctx.fill(this.pieces[id].path);
          ctx.stroke(this.pieces[id].path);
        }
        ctx.restore();
        this.paint();
      } else this.flash = null;
    }
    if (this.motion && now - this.motion.start >= 430) this.motion = null;
    if (this.motion) this.paint();
    for (const g of this.groups) {
      if (!this.visible(g)) continue;
      ctx.save();
      const from = this.motion?.origins.get(g);
      if (from) {
        const to = this.center(g, g.ids[0]);
        const delay = (g.ids[0] % 7) * 12;
        const progress = clamp((now - this.motion.start - delay) / 350, 0, 1);
        const remaining = (1 - progress) ** 3;
        ctx.translate((from.x - to.x) * remaining, (from.y - to.y) * remaining);
      }
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);
      pieceLayer(g.ids, this.drag?.group === g, this.level === 'expert' && this.selected?.group === g);
      ctx.restore();
    }
  }
  hit(p) {
    const ctx = this.ctx;
    ctx.save();
    ctx.resetTransform();
    for (let i = this.groups.length - 1; i >= 0; i--) {
      const group = this.groups[i];
      if (!this.visible(group)) continue;
      const q = rotated({ x: p.x - group.x, y: p.y - group.y }, -group.angle);
      for (const id of group.ids) {
        if (ctx.isPointInPath(this.pieces[id].path, q.x, q.y)) {
          ctx.restore();
          return { group, id };
        }
      }
    }
    ctx.restore();
    return null;
  }
  select(hit) {
    this.selected = hit;
    this.groups.splice(this.groups.indexOf(hit.group), 1);
    this.groups.push(hit.group);
  }
  rotate() {
    if (this.preview || this.level !== 'expert') return;
    if (!this.selected || !this.visible(this.selected.group)) {
      const group = this.groups.find((g) => this.visible(g));
      if (!group) return;
      this.select({ group, id: group.ids[0] });
    }
    const { group, id } = this.selected;
    const old = this.center(group, id);
    group.angle = (group.angle + turn) % (4 * turn);
    const now = this.center(group, id);
    group.x += old.x - now.x;
    group.y += old.y - now.y;
    this.constrain(group);
    if (!this.drag) this.drop(group);
    this.paint();
  }
  lock(group) {
    this.locked.push(...group.ids);
    if (!this.reduceMotion.matches) this.flash = { ids: group.ids, start: performance.now() };
    this.groups.splice(this.groups.indexOf(group), 1);
    this.selected = null;
    if (!this.groups.some((g) => this.visible(g))) this.edges = false;
  }
  drop(group) {
    // Equal rigid transforms mean neighboring pieces align, even off the board.
    const snap = (this.preview || this.level === 'easy' ? 0.43 : 0.25) * Math.min(1, this.pw);
    let joined = false;
    if (this.preview) group.angle = 0;
    if (!this.preview) {
      const neighbors = new Set(group.ids.flatMap((id) => this.pieces[id].neighbors));
      for (const other of this.groups.slice()) {
        if (other === group || other.angle !== group.angle || !this.visible(other)) continue;
        if (Math.hypot(group.x - other.x, group.y - other.y) > snap) continue;
        if (!other.ids.some((id) => neighbors.has(id))) continue;
        if (!joined) {
          group.x = other.x;
          group.y = other.y;
        }
        joined = true;
        group.ids.push(...other.ids);
        this.groups.splice(this.groups.indexOf(other), 1);
      }
    }
    if (group.angle === 0 && Math.hypot(group.x, group.y) <= snap) {
      this.lock(group);
      joined = true;
    } else this.constrain(group);
    if (joined) this.sound('snap');
    if (!this.preview) this.changed();
    this.paint();
  }
  hint() {
    this.cancel();
    this.motion = null;
    const group = this.selected?.group ?? this.groups.find((g) => this.visible(g));
    if (!group || !this.visible(group)) return;
    this.lock(group);
    this.sound('snap');
    this.zoom(1);
    this.changed();
  }
  zoom(value, anchor = { x: 0, y: 0 }, from = anchor) {
    if (!this.view) return;
    if (this.studio) {
      const v = this.view,
        before = this.world(from);
      v.zoom = clamp(value, 0.55, 4.5);
      this.studio.aim();
      const after = this.world(anchor);
      const dx = before.x - after.x,
        dy = before.y - after.y;
      if (Math.hypot(dx, dy) < 30) {
        v.x = clamp(v.x + dx, -this.W / this.scale / 2, this.W / this.scale / 2);
        v.y = clamp(v.y + dy, -this.H / this.scale / 2, this.H / this.scale / 2);
      }
      this.studio.aim();
      this.paint();
      return;
    }
    const v = this.view,
      zoom = clamp(value, 1, 4);
    v.x = clamp(anchor.x - ((from.x - v.x) * zoom) / v.zoom, ((1 - zoom) * this.W) / 2, ((zoom - 1) * this.W) / 2);
    v.y = clamp(anchor.y - ((from.y - v.y) * zoom) / v.zoom, ((1 - zoom) * this.H) / 2, ((zoom - 1) * this.H) / 2);
    v.zoom = zoom;
    this.paint();
  }
  screenPoint(event) {
    const box = this.canvas.parentElement.getBoundingClientRect();
    const x = event.clientX - box.left - this.W / 2,
      y = event.clientY - box.top - this.H / 2;
    if (this.studio) return { x, y };
    const planeY = y / (Math.cos(this.tilt) + (y * Math.sin(this.tilt)) / this.depth);
    return { x: x * (1 - (planeY * Math.sin(this.tilt)) / this.depth), y: planeY };
  }
  world(p, lift = 0) {
    if (this.studio) return this.studio.intersect(p, lift);
    const s = this.scale * this.view.zoom;
    return { x: (p.x - this.view.x) / s, y: (p.y - this.view.y) / s };
  }
  pinch() {
    const [a, b] = this.pointers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  }
  cancel() {
    if (this.drag?.group) Object.assign(this.drag.group, this.drag.origin);
    this.drag = null;
    this.pan = false;
    this.pointers.clear();
    this.canvas.style.cursor = '';
    if (this.image) this.paint();
  }
  bind() {
    const canvas = this.canvas;
    canvas.oncontextmenu = (e) => e.preventDefault();
    canvas.onwheel = (e) => {
      if (!this.image || this.drag) return;
      e.preventDefault();
      this.zoom(this.view.zoom * Math.exp(-e.deltaY * 0.002), this.screenPoint(e));
    };
    canvas.ondblclick = (e) => {
      if (this.image && !this.hit(this.world(this.screenPoint(e)))) this.resetView();
    };
    canvas.onpointerdown = (e) => {
      if (!this.image || this.pointers.size >= 2) return;
      this.motion = null;
      const p = this.screenPoint(e);
      const hit = this.hit(this.world(p));
      if (e.button === 2 && hit && !this.preview && this.level === 'expert') {
        this.select(hit);
        this.rotate();
        return;
      }
      this.pan = e.button !== 0 || e.shiftKey;
      canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, p);
      if (this.pointers.size === 2) {
        if (this.drag?.group) Object.assign(this.drag.group, this.drag.origin);
        this.drag = null;
        canvas.style.cursor = '';
        this.pan = true;
      } else if (hit && !this.pan) {
        this.select(hit);
        const g = hit.group;
        const origin = { x: g.x, y: g.y, angle: g.angle };
        if (this.preview) {
          const center = this.center(g, hit.id),
            piece = this.pieces[hit.id];
          Object.assign(g, { x: center.x - piece.x, y: center.y - piece.y, angle: 0 });
        }
        this.drag = { group: g, origin, start: p, moved: false };
        canvas.style.cursor = 'grabbing';
      } else {
        this.selected = null;
        canvas.style.cursor = this.pan ? 'move' : 'grabbing';
      }
      this.paint();
    };
    canvas.onpointermove = (e) => {
      if (!this.image) return;
      const p = this.screenPoint(e),
        prev = this.pointers.get(e.pointerId);
      if (!prev) {
        if (!this.pointers.size)
          canvas.style.cursor = this.hit(this.world(p)) ? 'grab' : this.studio || this.view.zoom > 1 ? 'move' : '';
        return;
      }
      const before = this.pointers.size === 2 && this.pinch();
      this.pointers.set(e.pointerId, p);
      if (before) {
        const after = this.pinch();
        this.zoom((this.view.zoom * after.span) / before.span, after, before);
      } else if (this.drag) {
        const { group, start } = this.drag;
        const a = this.world(prev),
          b = this.world(p);
        group.x += b.x - a.x;
        group.y += b.y - a.y;
        if (Math.hypot(p.x - start.x, p.y - start.y) > 4) this.drag.moved = true;
        this.paint();
      } else if (this.studio && !this.pan) {
        this.view.yaw -= ((p.x - prev.x) * Math.PI * 1.4) / this.W;
        this.view.pitch = clamp(this.view.pitch - ((p.y - prev.y) * 1.85) / this.H, 0, 1.39);
        this.studio.aim();
        this.paint();
      } else this.zoom(this.view.zoom, p, prev);
    };
    canvas.onpointerup = (e) => {
      if (!this.pointers.delete(e.pointerId)) return;
      if (!this.pointers.size) {
        this.pan = false;
        canvas.style.cursor = '';
        if (this.studio) document.getElementById('tilt').setAttribute('aria-pressed', this.view.pitch > 0.001);
      }
      if (!this.drag) return;
      const { group, moved } = this.drag;
      this.drag = null;
      canvas.style.cursor = '';
      if (!moved && !this.preview && this.level === 'expert') this.rotate();
      else this.drop(group);
    };
    canvas.onpointercancel = () => this.cancel();
  }
}
