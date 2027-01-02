(() => {
  "use strict";

  const M = Pipework;
  const { add, sub, mul, dot, cross, length, unit, lerp } = M.math;
  const RAD = Math.PI / 180;
  const VIEWS = {
    iso: [-58 * RAD, 32 * RAD],
    top: [-90 * RAD, Math.PI / 2],
    front: [-90 * RAD, 0],
    side: [0, 0],
  };
  const LIGHT = unit([-0.38, -0.58, 0.77]);
  const GRID_MAJOR_INTERVAL = 10;
  const MIN_GRID_PIXELS = 8;
  const STATS_UPDATE_MS = 200;
  const STATS_IDLE_MS = 400;
  const THEMES = {
    dark: {
      solids: {
        pipe: [105, 172, 172], fitting: [71, 109, 153], collar: [89, 133, 171], specialized: [150, 124, 193],
        thread: [160, 149, 117], attachment: [217, 166, 99], selection: [79, 227, 191], preview: [66, 217, 169],
      },
      gridMajor: "#9bb4c963", gridMinor: "#7998b133", neutral: "#adbfcd",
      axis: ["#ff5959", "#4bea7f", "#5b9eff"],
      overlay: "#182533e5", overlayBorder: "#426075",
      anchor: "#cdb5ff",
      markerFill: "#102825", marker: "#7ae0c4", highlight: "#a2ffdf",
      accentHalo: "#58eac53c", label: "#d1faee", labelLine: "#5abca6", labelBorder: "#487f78",
    },
    light: {
      solids: {
        pipe: [63, 149, 147], fitting: [63, 106, 167], collar: [81, 126, 181], specialized: [129, 94, 182],
        thread: [142, 128, 94], attachment: [174, 112, 45], selection: [27, 150, 108], preview: [29, 164, 120],
      },
      gridMajor: "#557d9f69", gridMinor: "#64849d36", neutral: "#536c7c",
      axis: ["#c8223f", "#107e42", "#1b5dcc"],
      overlay: "#f9fcfee8", overlayBorder: "#a8bed0",
      anchor: "#6d459c",
      markerFill: "#f2fff9", marker: "#117662", highlight: "#075d48",
      accentHalo: "#3caa833b", label: "#075843", labelLine: "#297b66", labelBorder: "#83b5a8",
    },
  };

  function axes(azimuth, elevation) {
    const right = [-Math.sin(azimuth), Math.cos(azimuth), 0];
    const view = [Math.cos(azimuth) * Math.cos(elevation), Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation)];
    return { right, up: cross(view, right), view };
  }

  function projection(azimuth, elevation, center, scale, x, y, distance) {
    const orientation = axes(azimuth, elevation);
    const { right, up, view } = orientation;
    const eye = distance ? add(center, mul(view, distance)) : null;
    const near = distance * 0.05;
    const far = distance * 8;
    const depth = world => dot(sub(world, center), view);
    const scaleAt = z => distance ? scale * distance / Math.max(near, distance - z) : scale;
    const screenOffset = (px, py) => add(mul(right, (px - x) / scale), mul(up, (y - py) / scale));
    return {
      ...orientation, eye, distance, near, far, depth, scale, scaleAt,
      point(world) {
        const local = sub(world, center);
        const z = dot(local, view);
        const magnification = scaleAt(z);
        return [x + magnification * dot(local, right), y - magnification * dot(local, up), z];
      },
      atDistance(px, py, fromEye) {
        return add(add(center, mul(view, distance - fromEye)), mul(screenOffset(px, py), distance ? fromEye / distance : 1));
      },
    };
  }

  function overlapsViewport(camera, box, width, height) {
    if (!box) return false;
    const center = camera.point(box.center);
    const extent = axis => box.halfSize.reduce((sum, radius, i) => sum + radius * Math.abs(axis[i]), 0);
    const pad = 8;
    if (!camera.eye) {
      const dx = extent(camera.right) * camera.scale, dy = extent(camera.up) * camera.scale;
      return center[0] + dx >= -pad && center[0] - dx <= width + pad &&
        center[1] + dy >= -pad && center[1] - dy <= height + pad;
    }

    // Projected box edges are straight on either side of the near-plane clamp.
    if (Math.abs(camera.distance - camera.near - center[2]) <= extent(camera.view)) return true;
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        for (const z of [-1, 1]) {
          const [px, py] = camera.point(add(box.center, [x * box.halfSize[0], y * box.halfSize[1], z * box.halfSize[2]]));
          left = Math.min(left, px);
          right = Math.max(right, px);
          top = Math.min(top, py);
          bottom = Math.max(bottom, py);
        }
      }
    }
    return right >= -pad && left <= width + pad && bottom >= -pad && top <= height + pad;
  }

  function workPlaneAxis(view) {
    if (Math.abs(view[2]) > 0.18) return 2;
    return Math.abs(view[0]) > Math.abs(view[1]) ? 0 : 1;
  }

  function pointOnPlane(camera, x, y, reference, axis) {
    const start = camera.eye || camera.atDistance(x, y, 0);
    const direction = camera.eye ? sub(camera.atDistance(x, y, camera.distance), start) : camera.view;
    if (Math.abs(direction[axis]) < 1e-9) return null;
    const t = (reference[axis] - start[axis]) / direction[axis];
    if (camera.eye && t * camera.distance < camera.near) return null;
    return add(start, mul(direction, t));
  }

  function gridCoverage(camera, width, height, reference, axis) {
    const corners = [[0, 0], [width, 0], [width, height], [0, height]];
    if (!camera.eye) return corners.map(([x, y]) => pointOnPlane(camera, x, y, reference, axis));

    // Intersect the grid plane with the viewing frustum, including where it crosses the horizon.
    const near = corners.map(([x, y]) => camera.atDistance(x, y, camera.near));
    const far = corners.map(([x, y]) => camera.atDistance(x, y, camera.far));
    const points = [];
    const intersect = (a, b) => {
      const da = a[axis] - reference[axis], db = b[axis] - reference[axis];
      if (da === 0) points.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) points.push(lerp(a, b, da / (da - db)));
    };
    for (let i = 0; i < corners.length; i++) {
      const j = (i + 1) % corners.length;
      intersect(near[i], near[j]);
      intersect(far[i], far[j]);
      intersect(near[i], far[i]);
    }
    return points;
  }

  function clipGridLine(camera, start, end) {
    if (!camera.eye) return [start, end];
    const first = camera.distance - camera.depth(start);
    const last = camera.distance - camera.depth(end);
    if (Math.min(first, last) > camera.far || Math.max(first, last) < camera.near) return null;
    const clamp = value => Math.max(camera.near, Math.min(camera.far, value));
    return first === last ? [start, end] :
      [lerp(start, end, (clamp(first) - first) / (last - first)), lerp(start, end, (clamp(last) - first) / (last - first))];
  }

  function splineSamples(tube) {
    const samples = [tube.points[0]];
    for (let i = 1; i < tube.points.length; i++) {
      const from = tube.points[i - 1];
      const to = tube.points[i];
      const distance = length(sub(to, from));
      const count = Math.min(12, Math.ceil(distance / Math.max(100, tube.radius * 5)));
      for (let j = 1; j <= count; j++) samples.push(lerp(from, to, j / count));
    }
    return samples;
  }

  const meshes = new WeakMap();

  function tubeMesh(tube, sides) {
    let bySides = meshes.get(tube);
    if (!bySides) meshes.set(tube, bySides = new Map());
    if (bySides.has(sides)) return bySides.get(sides);
    const samples = splineSamples(tube);
    const rings = [];
    let side = null;
    let startTangent;
    let endTangent;
    for (let i = 0; i < samples.length; i++) {
      const tangent = unit(sub(samples[Math.min(i + 1, samples.length - 1)], samples[Math.max(i - 1, 0)]));
      if (i === 0) startTangent = tangent;
      endTangent = tangent;
      const planar = side && sub(side, mul(tangent, dot(side, tangent)));
      side = planar && length(planar) > 0.001 ? unit(planar) : unit(cross(Math.abs(tangent[2]) > 0.96 ? [0, 1, 0] : [0, 0, 1], tangent));
      const up = cross(tangent, side);
      const t = i / (samples.length - 1);
      const radius = tube.radius * (1 - t) + (tube.endRadius ?? tube.radius) * t;
      const points = [];
      const normals = [];
      for (let j = 0; j < sides; j++) {
        const angle = j * 2 * Math.PI / sides;
        const normal = add(mul(side, Math.cos(angle)), mul(up, Math.sin(angle)));
        normals.push(normal);
        points.push(add(samples[i], mul(normal, radius)));
      }
      rings.push({ points, normals });
    }
    const bands = rings.slice(1).map((current, i) => {
      const previous = rings[i];
      return current.normals.map((normal, j) => {
        const next = (j + 1) % sides;
        const average = mul(add(add(previous.normals[j], previous.normals[next]), add(normal, current.normals[next])), 0.25);
        return { normal: average, light: dot(average, LIGHT) };
      });
    });
    const colour = tube.colour && [...tube.colour.slice(1)].map(digit => parseInt(digit, 16) * 17);
    const mesh = { samples, rings: rings.map(ring => ring.points), bands, startTangent, endTangent, colour };
    bySides.set(sides, mesh);
    return mesh;
  }

  function tubeFaces(tube, camera, output, variant) {
    if (!tube.points) {
      const center = camera.point(tube.point);
      output.push({ depth: center[2] - tube.radius * 0.3, center, radius: tube.radius * camera.scaleAt(center[2]), style: tube.style, variant });
      return;
    }
    const sides = tube.radius * camera.scaleAt(camera.depth(tube.points[0])) > 2 ? 12 : 8;
    const { samples, rings, bands, startTangent, endTangent, colour } = tubeMesh(tube, sides);
    if (samples.length < 2) return;
    const projected = rings.map(ring => ring.map(camera.point));
    const face = (points, normal, towardEye, style = tube.style, inner = null, light = dot(normal, LIGHT)) => {
      if (dot(normal, towardEye) < -0.015) return;
      output.push({
        points, inner, variant, style, colour,
        depth: points.reduce((sum, point) => sum + point[2], 0) / points.length,
        light,
      });
    };
    for (let i = 1; i < projected.length; i++) {
      const previous = projected[i - 1];
      const current = projected[i];
      const towardEye = camera.eye ? unit(sub(camera.eye, lerp(samples[i - 1], samples[i], 0.5))) : camera.view;
      for (let j = 0; j < sides; j++) {
        const next = (j + 1) % sides;
        const { normal, light } = bands[i - 1][j];
        face([previous[j], previous[next], current[next], current[j]], normal, towardEye, tube.style, null, light);
      }
    }
    const cap = (index, normal) => {
      const rim = projected[index];
      const towardEye = camera.eye ? unit(sub(camera.eye, samples[index])) : camera.view;
      if (!tube.hollow) {
        face(rim, normal, towardEye);
        return;
      }
      const center = camera.point(samples[index]);
      const interior = rim.map(point => lerp(center, point, 0.70));
      face(interior, normal, towardEye, "interior");
      face(rim, normal, towardEye, tube.style, interior);
    };
    cap(0, mul(startTangent, -1));
    cap(rings.length - 1, endTangent);
  }

  function stroke(ctx, points, color, width) {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function tracePolygon(ctx, points) {
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
  }

  function circle(ctx, x, y, radius, fill, line, width = 1) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (line) {
      ctx.strokeStyle = line;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  function box(ctx, x, y, w, h, fill, line) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fillStyle = fill;
    ctx.fill();
    if (line) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = line;
      ctx.stroke();
    }
  }

  function gridSpacing(scale) {
    return Math.max(1, 10 ** Math.ceil(Math.log10(MIN_GRID_PIXELS / scale)));
  }

  function screenDistance(x, y, a, b, distance) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const denominator = dx * dx + dy * dy;
    const t = denominator ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / denominator)) : 0;
    const depth = distance ? distance - 1 / ((1 - t) / (distance - a[2]) + t / (distance - b[2])) : a[2] + t * (b[2] - a[2]);
    return { distance: Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy), depth };
  }

  class Viewport {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.container = canvas.parentElement;
      this.context = canvas.getContext("2d", { alpha: true });
      this.callbacks = callbacks;
      this.width = 1;
      this.height = 1;
      this.pixels = 1;
      this.theme = THEMES.dark;
      this.center = [0, 0, 0];
      this.scale = 0.3;
      this.shift = [0, 0];
      this.grid = true;
      this.markers = true;
      this.mode = "select";
      this.view = "iso";
      this.perspective = false;
      [this.azimuth, this.elevation] = VIEWS.iso;
      this.pointers = new Map();
      this.entries = new WeakMap();
      this.needsFit = true;
      this.bindInput();
      new ResizeObserver(() => this.resize()).observe(this.container);
    }

    geometry(scene) {
      const entries = [...scene.items.values()].map(item => {
        let entry = this.entries.get(item);
        if (!entry) {
          const paths = M.tubesForItem(item);
          const bounds = M.tubeBounds(paths);
          const box = bounds && { center: lerp(bounds.minimum, bounds.maximum, 0.5),
            halfSize: mul(sub(bounds.maximum, bounds.minimum), 0.5) };
          entry = { id: item.part.id, item, paths, box, bounds };
          this.entries.set(item, entry);
        }
        return entry;
      });
      return { entries, bounds: M.bounds(scene, entries.map(entry => entry.bounds)) };
    }

    resize() {
      const { width, height } = this.container.getBoundingClientRect();
      this.width = Math.max(1, width);
      this.height = Math.max(1, height);
      this.pixels = Math.min(2, window.devicePixelRatio || 1);
      this.canvas.width = Math.round(this.width * this.pixels);
      this.canvas.height = Math.round(this.height * this.pixels);
      if (this.needsFit) this.fit();
      this.queue();
    }

    setScene(scene, { selected, selectedParts, target, preview, placing, anchorPreview, positioningAnchor, transformPivot } = {}) {
      this.scene = scene;
      this.selected = selected;
      this.selectedParts = selectedParts;
      this.target = target;
      this.preview = preview;
      this.placing = placing;
      this.anchorPreview = anchorPreview;
      this.transformPivot = transformPivot;
      const occupied = !placing && !positioningAnchor && !transformPivot ? this.occupiedPortMarkers() : [];
      this.portMarkers = [...occupied, ...scene.targets.filter(port => !port.anchor), ...scene.targets.filter(port => port.anchor)];
      this.canvas.dataset.positioningAnchor = String(!!positioningAnchor);
      const { entries, bounds } = this.geometry(scene);
      this.paths = entries;
      this.modelBounds = bounds;
      if (this.needsFit || (!scene.items.size && preview)) this.fit();
      this.queue();
    }

    setView(view) {
      this.view = view;
      [this.azimuth, this.elevation] = VIEWS[view];
      this.fit();
      this.callbacks.view?.(view);
    }

    setMode(mode) {
      this.mode = mode;
      this.canvas.dataset.mode = mode;
    }

    setTheme(theme) {
      this.theme = theme === "light" ? THEMES.light : THEMES.dark;
      this.queue();
    }

    fit() {
      if (!this.scene || this.width <= 1 || this.height <= 1) return;
      this.needsFit = false;
      const { minimum: low, maximum: high } = this.preview?.bounds || this.modelBounds;
      const minimum = low.slice();
      const maximum = high.slice();
      if (this.anchorPreview) {
        for (const point of [this.anchorPreview.point, ...this.anchorPreview.ports.map(port => port.point)]) {
          for (let i = 0; i < 3; i++) {
            minimum[i] = Math.min(minimum[i], point[i]);
            maximum[i] = Math.max(maximum[i], point[i]);
          }
        }
      }
      this.center = lerp(minimum, maximum, 0.5);
      const camera = this.camera(1, 0, 0);
      const minimumXY = [Infinity, Infinity], maximumXY = [-Infinity, -Infinity];
      const tubes = (this.preview?.repositioned || this.paths).flatMap(entry => entry.paths);
      if (this.preview) tubes.push(...this.preview.paths);
      for (const anchor of this.anchors()) tubes.push({ points: [anchor.point, ...anchor.ports.map(port => port.point)], radius: 0 });
      const reference = tubes.length ? tubes : [{ points: [minimum, maximum, [maximum[0], minimum[1], 0], [minimum[0], maximum[1], 0]], radius: 30 }];
      for (const tube of reference) {
        for (const world of tube.points || [tube.point]) {
          const point = camera.point(world);
          const radius = Math.max(tube.radius, tube.endRadius || 0) * camera.scaleAt(point[2]);
          for (let i = 0; i < 2; i++) {
            minimumXY[i] = Math.min(minimumXY[i], point[i] - radius);
            maximumXY[i] = Math.max(maximumXY[i], point[i] + radius);
          }
        }
      }
      const paddedWidth = this.width * 0.74;
      const paddedHeight = this.height * 0.62;
      this.scale = Math.min(2.3, paddedWidth / Math.max(400, maximumXY[0] - minimumXY[0]), paddedHeight / Math.max(330, maximumXY[1] - minimumXY[1]));
      this.shift = minimumXY.map((low, i) => -(low + maximumXY[i]) / 2 * this.scale);
      this.queue();
    }

    camera(scale = this.scale, x = this.width / 2 + this.shift[0], y = this.height * 0.48 + this.shift[1]) {
      let distance = 0;
      if (this.perspective) {
        const { minimum, maximum } = this.preview?.bounds || this.modelBounds;
        const middle = lerp(minimum, maximum, 0.5);
        let reach = length(sub(maximum, middle)) + length(sub(middle, this.center));
        if (this.anchorPreview) {
          for (const point of [this.anchorPreview.point, ...this.anchorPreview.ports.map(port => port.point)]) {
            reach = Math.max(reach, length(sub(point, this.center)));
          }
        }
        distance = Math.max(600, reach * 1.85);
      }
      return projection(this.azimuth, this.elevation, this.center, scale, x, y, distance);
    }

    pointOnWorkPlane(x, y, reference) {
      const camera = this.camera();
      return pointOnPlane(camera, x, y, reference, workPlaneAxis(camera.view))?.map(M.roundMm);
    }

    anchors() {
      const anchors = [...this.scene.anchors.values()];
      if (!this.anchorPreview) return anchors;
      return [...anchors.filter(anchor => anchor.definition.id !== this.anchorPreview.definition.id), this.anchorPreview];
    }

    queue() {
      if (this.frame) return;
      this.frame = requestAnimationFrame(timestamp => {
        this.frame = null;
        const start = performance.now();
        const faces = this.draw();
        if (faces !== undefined && this.callbacks.stats) this.recordStats(timestamp, performance.now() - start, faces);
      });
    }

    recordStats(timestamp, drawMs, faces) {
      const interval = this.lastFrameTime == null ? 0 : timestamp - this.lastFrameTime;
      const previousInterval = this.frameInterval;
      this.lastFrameTime = timestamp;
      this.frameInterval = interval > 0 ? (previousInterval ?? interval) * 0.8 + interval * 0.2 : null;
      if (!previousInterval || timestamp - this.lastStatsTime >= STATS_UPDATE_MS) {
        this.callbacks.stats({ fps: this.frameInterval === null ? null : 1000 / this.frameInterval, drawMs, faces });
        this.lastStatsTime = timestamp;
      }
      clearTimeout(this.statsIdle);
      // The viewport redraws on demand. Stop reporting a frame rate when it is quiet.
      this.statsIdle = setTimeout(() => {
        this.lastFrameTime = null;
        if (this.frameInterval === null) return;
        this.frameInterval = null;
        this.callbacks.stats({ fps: null, drawMs, faces });
      }, STATS_IDLE_MS);
    }

    draw() {
      if (!this.context || !this.scene) return;
      const ctx = this.context;
      ctx.setTransform(this.pixels, 0, 0, this.pixels, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      const camera = this.camera();
      const step = this.grid ? this.drawGrid(ctx, camera) : null;
      const majorStep = step === null ? null : step * GRID_MAJOR_INTERVAL;
      if (step !== this.gridStep) {
        this.gridStep = step;
        this.callbacks.grid?.(step, majorStep);
      }
      const faces = [];
      const model = this.preview?.repositioned || this.paths;
      for (const entry of model) {
        const selected = entry.id && (entry.id === this.selected || this.selectedParts?.has(entry.id));
        if (!(selected && camera.eye) && !overlapsViewport(camera, entry.box, this.width, this.height)) continue;
        for (const tube of entry.paths) {
          if (selected && tube.points) {
            const points = tube.points.map(camera.point);
            const scale = camera.scaleAt((points[0][2] + points.at(-1)[2]) / 2);
            stroke(ctx, points, this.theme.accentHalo, 2 * tube.radius * scale + 6);
          }
          const specialized = entry.item?.entity.category === "specialized" && tube.style !== "thread";
          const variant = selected ? "selection" : specialized ? "specialized" : "";
          tubeFaces(tube, camera, faces, variant);
        }
      }
      faces.sort((a, b) => a.depth - b.depth);
      this.drawFaces(ctx, faces);
      let renderedFaces = faces.length;
      if (majorStep !== null) this.drawOrigin(ctx, camera, majorStep);
      if (this.preview?.paths) {
        const next = [];
        for (const tube of this.preview.paths) tubeFaces(tube, camera, next, "preview");
        renderedFaces += next.length;
        next.sort((a, b) => a.depth - b.depth);
        ctx.globalAlpha = 0.59;
        this.drawFaces(ctx, next);
        ctx.globalAlpha = 1;
        const end = this.preview.end;
        if (end) {
          const [x, y] = camera.point(end.point);
          circle(ctx, x, y, 5, this.theme.markerFill, this.theme.marker, 1.25);
        }
      }
      this.drawMarkers(ctx, camera);
      this.drawAnchors(ctx, camera);
      this.drawSelection(ctx, camera);
      if (this.transformPivot) this.drawTransformPivot(ctx, camera);
      this.drawAxes(ctx, camera);
      return renderedFaces;
    }

    drawFaces(ctx, faces) {
      const solids = this.theme.solids;
      for (const face of faces) {
        const base = face.colour || solids[face.variant] || solids[face.style] || solids.pipe;
        if (face.center) {
          const [x, y] = face.center;
          const radius = Math.max(0.2, face.radius);
          const gradient = ctx.createRadialGradient(x - radius * 0.32, y - radius * 0.49, 0, x, y, radius);
          gradient.addColorStop(0, `rgb(${base.map(c => Math.min(255, Math.round(c * 1.23))).join(" ")})`);
          gradient.addColorStop(1, `rgb(${base.map(c => Math.round(c * 0.6)).join(" ")})`);
          circle(ctx, x, y, radius, gradient);
          continue;
        }
        const shade = face.style === "interior" ? 0.28 : 0.73 + 0.38 * Math.max(-0.2, face.light);
        const color = `rgb(${base.map(value => Math.min(255, Math.round(value * shade))).join(" ")})`;
        ctx.beginPath();
        tracePolygon(ctx, face.points);
        if (face.inner) tracePolygon(ctx, face.inner);
        ctx.fillStyle = color;
        ctx.fill("evenodd");
        ctx.strokeStyle = color;
        ctx.lineWidth = 0.34;
        ctx.stroke();
      }
    }

    drawGrid(ctx, camera) {
      const { width, height, scale } = this;
      const theme = this.theme;
      const planeAxis = workPlaneAxis(camera.view);
      const reference = M.ORIGIN.point;
      const axes = [0, 1, 2].filter(axis => axis !== planeAxis);
      const points = gridCoverage(camera, width, height, reference, planeAxis);
      if (!points.length) return gridSpacing(scale);
      const extents = axes.map(axis => {
        const coordinates = points.map(point => point[axis]);
        return [Math.min(...coordinates), Math.max(...coordinates)];
      });
      // A view along the grid can cover thousands of intervals near the horizon.
      const span = Math.max(...extents.map(([min, max]) => max - min));
      const step = gridSpacing(camera.eye ? Math.min(scale, 8000 / Math.max(1, span)) : scale);
      const ranges = extents.map(([min, max]) => [Math.floor(min / step), Math.ceil(max / step)]);
      const minor = new Path2D();
      const major = new Path2D();
      for (const [index, axis] of axes.entries()) {
        const perpendicular = axes[1 - index];
        const start = reference.slice();
        const end = reference.slice();
        start[perpendicular] = ranges[1 - index][0] * step;
        end[perpendicular] = ranges[1 - index][1] * step;
        const [first, last] = ranges[index];
        for (let offset = 0; offset <= last - first; offset++) {
          const i = first + offset;
          start[axis] = end[axis] = i * step;
          const segment = clipGridLine(camera, start, end);
          if (!segment) continue;
          const [[x1, y1], [x2, y2]] = segment.map(camera.point);
          const path = i % GRID_MAJOR_INTERVAL === 0 ? major : minor;
          path.moveTo(x1, y1);
          path.lineTo(x2, y2);
        }
      }
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = theme.gridMinor;
      ctx.stroke(minor);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = theme.gridMajor;
      ctx.stroke(major);
      return step;
    }

    drawTransformPivot(ctx, camera) {
      const [x, y] = camera.point(this.transformPivot);
      const theme = this.theme;
      circle(ctx, x, y, 8, theme.markerFill, theme.highlight, 1.5);
      stroke(ctx, [[x - 4, y], [x + 4, y]], theme.highlight, 1.5);
      stroke(ctx, [[x, y - 4], [x, y + 4]], theme.highlight, 1.5);
    }

    drawOrigin(ctx, camera, axisLength) {
      if (camera.eye && camera.distance - camera.depth(M.ORIGIN.point) < camera.near) return;
      const origin = camera.point(M.ORIGIN.point);
      const endpoints = [[axisLength, 0, 0], [0, axisLength, 0], [0, 0, axisLength]];
      endpoints.forEach((endpoint, axis) => {
        const segment = clipGridLine(camera, M.ORIGIN.point, endpoint);
        if (segment) stroke(ctx, segment.map(camera.point), this.theme.axis[axis], 1.6);
      });
      ctx.font = '11px "Cascadia Mono", monospace';
      ctx.fillStyle = this.theme.neutral;
      ctx.fillText("0, 0, 0", origin[0] + 5, origin[1] + 25);
    }

    occupiedPortMarkers() {
      const ports = [];
      const seen = new Set();
      for (const item of this.scene.items.values()) {
        for (const port of item.ports) {
          const linked = this.scene.links.get(port.key);
          if (seen.has(port.key) || (!linked && !this.scene.assigned.has(port.key))) continue;
          const linkedVisible = linked?.item && this.scene.items.has(linked.item.part.id);
          // Joined port mouths coincide. Prefer the selected side of the joint.
          const preferLinked = linkedVisible && (linked.key === this.target ||
            (port.key !== this.target && linked.item.part.id === this.selected));
          ports.push(preferLinked ? linked : port);
          if (linkedVisible) seen.add(linked.key);
        }
      }
      return ports;
    }

    drawMarkers(ctx, camera) {
      const theme = this.theme;
      for (const port of this.portMarkers) {
        if (port.anchor) continue;
        const active = this.target === port.key;
        if (!this.markers && !this.placing && !active) continue;
        const [x, y, z] = camera.point(port.point);
        if (camera.eye && camera.distance - z < camera.near) continue;
        if (x < -10 || x > this.width + 10 || y < -10 || y > this.height + 10) continue;
        if (!active && (this.scene.links.has(port.key) || this.scene.assigned.has(port.key))) {
          circle(ctx, x, y, 3.5, theme.overlay, theme.neutral, 1.25);
          continue;
        }
        circle(ctx, x, y, active ? 13 : 10, theme.accentHalo);
        circle(ctx, x, y, active ? 6 : 4.5, theme.markerFill, active ? theme.highlight : theme.marker, active ? 1.8 : 1.3);
        if (active) circle(ctx, x, y, 2.25, theme.highlight);
        if (active && this.placing) {
          const label = port.item ? port.item.label + " / " + port.name : "Origin";
          ctx.font = '11px "Cascadia Mono", monospace';
          const width = ctx.measureText(label).width + 18;
          const tx = Math.max(12, Math.min(this.width - width - 12, x + 13));
          const ty = y - 28;
          box(ctx, tx, ty, width, 20, theme.markerFill, theme.labelBorder);
          ctx.fillStyle = theme.label;
          ctx.fillText(label, tx + 9, ty + 14);
        }
      }
    }

    drawAnchors(ctx, camera) {
      const theme = this.theme;
      for (const anchor of this.anchors()) {
        const editing = anchor === this.anchorPreview;
        const hasTarget = anchor.ports.some(port => port.key === this.target);
        if (!editing && !this.markers && !this.placing && !hasTarget) continue;
        const base = camera.point(anchor.point);
        for (const port of anchor.ports) {
          const center = camera.point(port.point);
          const occupied = this.scene.links.has(port.key);
          const active = port.key === this.target;
          ctx.globalAlpha = editing || active ? 1 : occupied ? 0.38 : 0.73;
          ctx.setLineDash([4, 4]);
          stroke(ctx, [base, center], theme.anchor, 1.2);
          ctx.setLineDash([]);
          if (occupied && !editing) continue;
          const along = camera.point(add(port.point, mul(port.vector, 22 / this.scale)));
          const dx = along[0] - center[0], dy = along[1] - center[1];
          if (Math.hypot(dx, dy) >= 6) {
            const [u, v] = unit([dx, dy]);
            stroke(ctx, [center, along], theme.anchor, 1.5);
            stroke(ctx, [[along[0] - 5 * u + 3 * v, along[1] - 5 * v - 3 * u], along,
              [along[0] - 5 * u - 3 * v, along[1] - 5 * v + 3 * u]], theme.anchor, 1.4);
          }
          circle(ctx, center[0], center[1], active ? 6.5 : 4.8, theme.overlay, theme.anchor, active ? 2 : 1.4);
          if (editing || active) {
            ctx.font = '11px "Cascadia Mono", monospace';
            const label = editing ? port.name : anchor.label + " · " + port.name;
            const width = ctx.measureText(label).width + 12;
            const x = Math.min(this.width - width - 8, Math.max(8, center[0] + 9));
            const y = center[1] - 26;
            box(ctx, x, y, width, 19, theme.overlay, theme.anchor);
            ctx.fillStyle = theme.anchor;
            ctx.fillText(label, x + 6, y + 13);
          }
        }
        ctx.globalAlpha = 1;
        const [x, y] = base;
        stroke(ctx, [[x - 5, y], [x, y - 5], [x + 5, y], [x, y + 5], [x - 5, y]], theme.anchor, 1.3);
      }
    }

    drawSelection(ctx, camera) {
      const theme = this.theme;
      const item = this.scene.items.get(this.selected);
      if (!item || this.placing || this.selectedParts?.size > 1 || this.width < 310) return;
      const portA = item.port?.point || item.ports[0].point;
      const portB = item.port?.point || item.ports.at(-1).point;
      const [x1, y1] = camera.point(portA);
      const [x2, y2] = camera.point(portB);
      const x = (x1 + x2) / 2;
      const y = (y1 + y2) / 2;
      if (x < 15 || x > this.width - 15 || y < 20 || y > this.height - 24) return;
      const label = item.label + "  ·  " + (item.part.kind === "pipe" ? M.mm(item.span) : item.entity.name);
      ctx.font = '600 12px "Cascadia Mono", monospace';
      const width = ctx.measureText(label).width + 20;
      const left = Math.max(12, Math.min(this.width - width - 12, x - width / 2));
      stroke(ctx, [[x, y - 6], [x, y - 18]], theme.labelLine, 1);
      box(ctx, left, y - 43, width, 25, theme.markerFill, theme.labelBorder);
      ctx.fillStyle = theme.label;
      ctx.fillText(label, left + 10, y - 27);
    }

    drawAxes(ctx, camera) {
      const origin = [this.width - 53, 108];
      const theme = this.theme;
      const orientation = [
        { vector: [1, 0, 0], label: "X", color: theme.axis[0] },
        { vector: [0, 1, 0], label: "Y", color: theme.axis[1] },
        { vector: [0, 0, 1], label: "Z", color: theme.axis[2] },
      ].map(axis => ({ ...axis, depth: dot(axis.vector, camera.view) })).sort((a, b) => a.depth - b.depth);
      circle(ctx, ...origin, 34, theme.overlay, theme.overlayBorder);
      for (const axis of orientation) {
        const point = [origin[0] + dot(axis.vector, camera.right) * 23, origin[1] - dot(axis.vector, camera.up) * 23];
        if (Math.hypot(point[0] - origin[0], point[1] - origin[1]) < 5) continue;
        stroke(ctx, [origin, point], axis.color, 1.7);
        circle(ctx, ...point, 7.5, theme.overlay, axis.color, 1);
        ctx.font = '600 9px "Cascadia Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = axis.color;
        ctx.fillText(axis.label, point[0], point[1] + 3.3);
        ctx.textAlign = "start";
      }
      circle(ctx, ...origin, 2.4, theme.neutral);
    }

    hit(x, y, partsOnly = false) {
      const camera = this.camera();
      let closest = null;
      if (!partsOnly && (this.markers || this.placing)) {
        for (const port of this.portMarkers) {
          const center = camera.point(port.point);
          if (camera.eye && camera.distance - center[2] < camera.near) continue;
          const distance = Math.hypot(x - center[0], y - center[1]);
          const occupied = this.scene.links.has(port.key) || this.scene.assigned.has(port.key);
          if (distance > (occupied ? 8 : 12) || (closest && closest.distance < distance)) continue;
          closest = { kind: "port", key: port.key, distance };
        }
      }
      if (closest) return closest;
      if (!partsOnly && this.markers && !this.placing) {
        for (const anchor of this.scene.anchors.values()) {
          const point = camera.point(anchor.point);
          if (Math.hypot(x - point[0], y - point[1]) <= 9) return { kind: "anchor", id: anchor.definition.id };
        }
      }
      let component = null;
      for (const { id, paths } of this.paths) {
        for (const tube of paths) {
          const points = (tube.points || [tube.point, tube.point]).map(camera.point);
          for (let i = 1; i < points.length; i++) {
            const test = screenDistance(x, y, points[i - 1], points[i], camera.distance);
            const radius = Math.max(5, Math.max(tube.radius, tube.endRadius || 0) * camera.scaleAt(test.depth) + 4);
            if (test.distance > radius || (component && component.depth > test.depth)) continue;
            component = { kind: "part", id, depth: test.depth };
          }
        }
      }
      return component;
    }

    zoomAt(factor, x, y) {
      const original = this.scale;
      this.scale = Math.min(40, Math.max(0.00006, original * factor));
      const relative = this.scale / original;
      const anchor = [this.width / 2, this.height * 0.48];
      this.shift = this.shift.map((shift, i) => (shift - [x, y][i] + anchor[i]) * relative + [x, y][i] - anchor[i]);
      this.queue();
    }

    bindInput() {
      const canvas = this.canvas;
      canvas.addEventListener("contextmenu", event => event.preventDefault());
      canvas.addEventListener("pointerdown", event => {
        if (event.button > 2) return;
        canvas.setPointerCapture(event.pointerId);
        this.pointers.set(event.pointerId, [event.clientX, event.clientY]);
        this.drag = { x: event.clientX, y: event.clientY, moved: this.pointers.size > 1,
          mode: event.button === 0 && !event.shiftKey ? this.mode : "pan" };
      });
      canvas.addEventListener("pointermove", event => {
        if (!this.pointers.has(event.pointerId) || !this.drag) return;
        const next = [event.clientX, event.clientY];
        const last = this.pointers.get(event.pointerId);
        const [dx, dy] = sub(next, last);
        this.pointers.set(event.pointerId, next);
        if (this.pointers.size > 1) {
          const other = [...this.pointers].find(([id]) => id !== event.pointerId)[1];
          const before = length(sub(last, other));
          const after = length(sub(next, other));
          const rect = canvas.getBoundingClientRect();
          if (before > 2 && after > 2) this.zoomAt(after / before, (next[0] + other[0]) / 2 - rect.left, (next[1] + other[1]) / 2 - rect.top);
          this.drag.moved = true;
          return;
        }
        if (!this.drag.moved && Math.hypot(event.clientX - this.drag.x, event.clientY - this.drag.y) < 4) return;
        this.drag.moved = true;
        canvas.classList.add("dragging");
        if (this.drag.mode === "pan") {
          this.shift[0] += dx;
          this.shift[1] += dy;
        } else {
          this.azimuth -= dx * 0.009;
          this.elevation = Math.max(-1.52, Math.min(1.556, this.elevation + dy * 0.009));
          this.view = "orbit";
          this.callbacks.view?.("orbit");
        }
        this.queue();
      });
      const release = event => {
        const wasDragging = this.drag?.moved;
        this.pointers.delete(event.pointerId);
        if (this.pointers.size) return;
        this.drag = null;
        canvas.classList.remove("dragging");
        if (event.type !== "pointerup" || event.button !== 0 || wasDragging) return;
        const rect = canvas.getBoundingClientRect();
        const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
        const extend = (event.ctrlKey || event.metaKey) && !this.placing && canvas.dataset.positioningAnchor !== "true";
        this.callbacks.pick?.(this.hit(point.x, point.y, extend), point, extend);
      };
      canvas.addEventListener("pointerup", release);
      canvas.addEventListener("pointercancel", release);
      canvas.addEventListener("wheel", event => {
        event.preventDefault();
        const rect = canvas.getBoundingClientRect();
        this.zoomAt(Math.exp(-Math.sign(event.deltaY) * Math.min(450, Math.abs(event.deltaY)) * 0.0019),
          event.clientX - rect.left, event.clientY - rect.top);
      }, { passive: false });
    }
  }

  M.Viewport = Viewport;
  M.cameraAxes = axes;
  M.cameraViews = VIEWS;
})();
