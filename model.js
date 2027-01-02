(() => {
  "use strict";

  const math = {
    add: (a, b) => a.map((value, i) => value + b[i]),
    sub: (a, b) => a.map((value, i) => value - b[i]),
    mul: (a, scalar) => a.map(value => value * scalar),
    dot: (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0),
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    length: a => Math.hypot(...a),
  };
  math.unit = a => math.mul(a, 1 / math.length(a));
  math.lerp = (a, b, t) => math.add(math.mul(a, 1 - t), math.mul(b, t));
  const { add, sub, mul, dot, cross, length, unit, lerp } = math;

  const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const DIAGONALS = [[0, 1], [0, 2], [1, 2]].flatMap(([a, b]) => [1, -1].flatMap(first => [1, -1].map(second => {
    const vector = [0, 0, 0];
    vector[a] = first;
    vector[b] = second;
    return vector;
  })));
  const DIRECTIONS = [...AXES, ...DIAGONALS].map(vector => ({
    key: vector.join(","),
    label: vector.map((value, i) => value ? (value === 1 ? "+" : "−") + "XYZ"[i] : "").filter(Boolean).join(" "),
    vector: unit(vector),
  }));
  const DIRECTION = Object.fromEntries(DIRECTIONS.map(dir => [dir.key, dir]));
  const CONNECTIONS = { socket: "Socket", male: "Male thread", female: "Female thread" };
  const SHAPES = {
    coupler: "Coupler", elbow45: "45° elbow", elbow90: "90° elbow", tee: "Tee", cross: "Cross",
    reducer: "Reducer", bend: "90° bend", crossover: "Crossover", cap: "Cap", threaded: "Threaded elbow",
    mixer: "Hot/cold mixer with shower", diverter: "4-way diverter", custom: "Custom junction",
  };
  const VALVES = {
    mixer: "Wall-mounted mixer with an integral tap. All three male ports face the wall. The inlets are 150 mm apart and the shower outlet is 150 mm above their midpoint.",
    diverter: "The hot and cold inlets and straight spout form a tee. The push button selects the spout or raised shower outlet.",
  };
  const ATTACHMENT_SHAPES = { tap: "Tap", shower: "Shower head", fixture: "Fixture" };
  const ORIGIN = { key: "origin", point: [0, 0, 0], name: "Origin" };
  const ORIGIN_DIRECTION = "1,0,0";
  const TYPES = ["pipes", "fittings", "attachments"];
  const CATALOG_FIELDS = {
    pipes: ["description", "diameter", "stock"],
    fittings: ["description", "category", "shape"],
    attachments: ["description", "pipeId", "connection", "shape"],
  };
  const PORT_OFFSETS = ["offsetX", "offsetY", "offsetZ"];
  const PORT_FIELDS = ["name", "pipeId", "direction", "connection", "suggestedAttachmentId", "positionUnit", ...PORT_OFFSETS,
    "depthUnit", "depthValue"];
  const PROJECT = "plumbing-project";
  const SCHEMA = "plumbing-schema";
  const VERSION = 8;
  const LEGACY_VERSIONS = [1, 2, 3, 4, 5, 6, 7];
  const PORT_SEPARATOR = "/";
  const EPSILON = 1e-6;
  const IDENTITY_ROTATION = Object.freeze([0, 0, 0, 1]);
  const DEFAULT_LAYER = Object.freeze({ id: "default", name: "Default", visible: true });
  const COLOUR_DIGITS = "0369cf";
  const isPipeColour = colour => typeof colour === "string" && /^#[0369cf]{3}$/i.test(colour);
  const id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
  const clone = value => JSON.parse(JSON.stringify(value));
  const key = (partId, portId) => partId + PORT_SEPARATOR + portId;
  const anchorKey = (anchorId, portId) => "anchor" + PORT_SEPARATOR + key(anchorId, portId);
  const mountKey = mount => mount.anchorId !== undefined ? anchorKey(mount.anchorId, mount.portId) : key(mount.partId, mount.portId);
  const inletOf = part => part.kind === "pipe" ? "start" : part.inlet;
  // Round half-millimeter ties away from zero so mirrored offsets stay mirrored.
  const roundMm = value => {
    const magnitude = Math.round(Math.abs(value) + 1e-9);
    return magnitude && value < 0 ? -magnitude : magnitude;
  };
  const format = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
  const number = value => format.format(roundMm(value));
  const mm = value => number(value) + " mm";
  const isId = value => typeof value === "string" && /^[a-zA-Z0-9_-]{1,90}$/.test(value);
  const isText = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
  const positiveMm = value => Number.isInteger(value) && value >= 1 && value <= 1e7;
  const positionMm = value => Number.isInteger(value) && Math.abs(value) <= 1e7;
  const has = (object, property) => Object.hasOwn(object, property);
  const must = (condition, message) => { if (!condition) throw new Error(message); };
  const connectionLabel = connection => CONNECTIONS[connection] || "Pipe end";

  function basis(axis) {
    const reference = Math.abs(axis[2]) > 0.99 ? [0, 1, 0] : [0, 0, 1];
    const right = unit(cross(reference, axis));
    return [axis, right, cross(axis, right)];
  }

  function rotation(from, to, steps) {
    const local = basis(from);
    const [axis, right, up] = basis(to);
    const theta = steps * Math.PI / 4;
    const s = Math.sin(theta);
    const c = Math.cos(theta);
    const rolledRight = add(mul(right, c), mul(up, s));
    const rolledUp = add(mul(up, c), mul(right, -s));
    return point => add(add(mul(axis, dot(point, local[0])), mul(rolledRight, dot(point, local[1]))), mul(rolledUp, dot(point, local[2])));
  }

  function rotateVector(quaternion, vector) {
    const axis = quaternion.slice(0, 3);
    const twiceCross = mul(cross(axis, vector), 2);
    return add(add(vector, mul(twiceCross, quaternion[3])), cross(axis, twiceCross));
  }

  function composeRotation(left, right) {
    const a = left.slice(0, 3), b = right.slice(0, 3);
    const vector = add(add(mul(b, left[3]), mul(a, right[3])), cross(a, b));
    return unit([...vector, left[3] * right[3] - dot(a, b)]);
  }

  function rotateStep(current, axis, sign) {
    const step = [0, 0, 0, Math.cos(Math.PI / 8)];
    step[axis] = sign * Math.sin(Math.PI / 8);
    return composeRotation(step, current);
  }

  function isVector(value, size) {
    return Array.isArray(value) && value.length === size && value.every(Number.isFinite);
  }

  function isUnitVector(value, size) {
    return isVector(value, size) && Math.abs(length(value) - 1) < EPSILON;
  }

  function portDefinition(id, name, pipeId, direction, position, connection = "socket") {
    return {
      id, name, pipeId, direction, connection,
      position: { unit: "diameters", coordinates: position },
      depth: { unit: "percent", value: connection === "socket" ? 45 : 0 },
    };
  }

  function templatePorts(shape, pipeId, secondSize = pipeId, tapId = "") {
    const straight = (offset = 1.3) => [
      portDefinition("in", "Inlet", pipeId, "-1,0,0", [-offset, 0, 0]),
      portDefinition("out", "Outlet", secondSize, "1,0,0", [offset, 0, 0]),
    ];
    const elbow = (offset, x, y, direction = "0,1,0", connection = "socket") => [
      portDefinition("in", "Inlet", pipeId, "-1,0,0", [-offset, 0, 0]),
      portDefinition("out", "Outlet", secondSize, direction, [x, y, 0], connection),
    ];
    const branch = (portId, label, sign) => portDefinition(portId, label, secondSize, "0," + sign + ",0", [0, 1.55 * sign, 0]);
    const fixed = (id, name, direction, coordinates, connection, size = pipeId) => ({
      ...portDefinition(id, name, size, direction, coordinates, connection),
      position: { unit: "mm", coordinates },
    });
    switch (shape) {
      case "elbow45": return elbow(1.4, 0.99, 0.99, "1,1,0");
      case "elbow90": return elbow(1.45, 0, 1.45);
      case "bend": return elbow(3.7, 0, 3.7);
      case "tee": return [...straight(1.5), branch("branch", "Branch", 1)];
      case "cross": return [...straight(1.5), branch("branch", "Branch", 1), branch("branch-2", "Opposite branch", -1)];
      case "cap": return [portDefinition("in", "Socket", pipeId, "-1,0,0", [-0.6, 0, 0])];
      case "crossover": return straight(3.9);
      case "threaded": {
        const ports = elbow(1.55, 0, 1.5, "0,1,0", "female");
        ports[1].name = "Threaded outlet";
        if (tapId) ports[1].suggestedAttachmentId = tapId;
        return ports;
      }
      case "mixer": return [
        fixed("hot", "Hot inlet", "-1,0,0", [0, -75, 0], "male"),
        fixed("cold", "Cold inlet", "-1,0,0", [0, 75, 0], "male"),
        fixed("shower", "Shower outlet", "-1,0,0", [0, 0, 150], "male", secondSize),
      ];
      case "diverter": return [
        fixed("hot", "Hot inlet", "0,-1,0", [0, -45, 0], "female"),
        fixed("cold", "Cold inlet", "0,1,0", [0, 45, 0], "female"),
        fixed("shower", "Shower outlet", "0,0,1", [0, 0, 75], "male", secondSize),
        fixed("spout", "Spout outlet", "0,0,-1", [0, 0, -75], "male", secondSize),
      ];
      default: return straight();
    }
  }

  function valveDefinition(shape, pipeId, name = SHAPES[shape]) {
    return { id: "fitting-" + shape, name, description: VALVES[shape], category: "specialized", shape, ports: templatePorts(shape, pipeId) };
  }

  function showerHeadDefinition(pipeId, name = ATTACHMENT_SHAPES.shower) {
    return { id: "shower-20", name, description: "Mounts to a matching female-thread port.", pipeId, connection: "male", shape: "shower" };
  }

  function starterSchema() {
    const diameters = [20, 25, 32, 40, 50, 63];
    const pipes = diameters.map(diameter => ({ id: "pipe-" + diameter, name: "Ø" + diameter + " mm pipe", diameter, stock: 3000, description: "" }));
    const shapes = Object.keys(SHAPES).filter(shape => shape !== "custom");
    const fittings = shapes.map(shape => {
      if (has(VALVES, shape)) return valveDefinition(shape, "pipe-20");
      const threaded = shape === "threaded";
      const firstSize = threaded ? "pipe-20" : "pipe-32";
      const secondSize = shape === "reducer" ? "pipe-20" : firstSize;
      return {
        id: "fitting-" + shape, name: SHAPES[shape], description: "",
        category: threaded ? "specialized" : "fundamental",
        shape, ports: templatePorts(shape, firstSize, secondSize, threaded ? "tap-20" : ""),
      };
    });
    const attachments = [
      { id: "tap-20", name: "Tap", description: "Fits the threaded elbow outlet.", pipeId: "pipe-20", connection: "male", shape: "tap" },
      showerHeadDefinition("pipe-20"),
    ];
    return { type: SCHEMA, version: VERSION, pipes, fittings, attachments };
  }

  function blankProject(name = "Untitled layout", schema = starterSchema()) {
    return { type: PROJECT, version: VERSION, name, schema: clone(schema), layout: { anchors: [], parts: [], attachments: [] } };
  }

  function exampleProject() {
    const project = blankProject("Utility room example");
    const parts = project.layout.parts;
    const pipe = (id, span, from, port = "end", diameter = 32) => parts.push({
      id, kind: "pipe", entityId: "pipe-" + diameter, direction: ORIGIN_DIRECTION, roll: 0,
      mount: from ? { partId: from, portId: port } : null, length: { mode: "span", value: span },
    });
    const fitting = (id, shape, from, port = "end", roll = 0) => parts.push({
      id, kind: "fitting", entityId: "fitting-" + shape, inlet: "in",
      mount: { partId: from, portId: port }, direction: ORIGIN_DIRECTION, roll,
    });
    pipe("p1", 950);
    fitting("f1", "elbow90", "p1");
    pipe("p2", 540, "f1", "out");
    fitting("f2", "tee", "p2", "end", 2);
    pipe("p3", 720, "f2", "out");
    fitting("f3", "bend", "p3", "end", 0);
    pipe("p4", 555, "f3", "out");
    fitting("f4", "cap", "p4");
    pipe("p5", 485, "f2", "branch");
    fitting("f5", "reducer", "p5");
    pipe("p6", 190, "f5", "out", 20);
    fitting("f6", "threaded", "p6", "end", 2);
    return project;
  }

  function compatible(first, second) {
    if (first.diameter !== second.diameter) return false;
    return (first.connection === "socket" && second.connection === "pipe") ||
      (second.connection === "socket" && first.connection === "pipe") ||
      (first.connection === "male" && second.connection === "female") ||
      (second.connection === "male" && first.connection === "female");
  }

  function nameWithSuffix(name, suffix) {
    return name.slice(0, 71 - suffix.length).trimEnd() + " " + suffix;
  }

  const catalogNameKey = name => name.trim().normalize("NFC").toLowerCase();

  function availableCatalogName(name, names) {
    if (!names.has(catalogNameKey(name))) return name;
    for (let count = 2; ; count++) {
      const candidate = nameWithSuffix(name, String(count));
      if (!names.has(catalogNameKey(candidate))) return candidate;
    }
  }

  function catalogPortValue(port, field) {
    if (field === "positionUnit") return port.position?.unit;
    if (field === "depthUnit") return port.depth?.unit;
    if (field === "depthValue" && port.depth) return { ...port.depth };
    const axis = PORT_OFFSETS.indexOf(field);
    if (axis >= 0 && port.position) return { unit: port.position.unit, value: port.position.coordinates?.[axis] };
    return port[field];
  }

  function convertPortMeasurement(setting, unit, ratio, relativeUnit) {
    if (!setting || !Number.isFinite(setting.value) || !["mm", relativeUnit].includes(setting.unit)) return undefined;
    if (setting.unit === unit) return setting.value;
    return unit === "mm" ? roundMm(setting.value * ratio) : setting.value / ratio;
  }

  function catalogEntity(type, definition, parent, pipes) {
    if (!parent) return definition;
    const item = { id: definition.id, parentId: definition.parentId, name: definition.name };
    for (const field of CATALOG_FIELDS[type]) item[field] = has(definition, field) ? definition[field] : parent[field];
    if (type !== "fittings") return item;

    must(Array.isArray(parent.ports), item.name + " refers to a fitting without a port list.");
    const inherited = new Map(parent.ports.map(port => [port.id, port]));
    const order = has(definition, "portOrder") ? definition.portOrder : [...inherited.keys()];
    const overrides = has(definition, "portOverrides") ? definition.portOverrides : [];
    must(Array.isArray(order) && order.every(isId) && order.length <= 8 &&
      Array.isArray(overrides) && overrides.length <= 8, item.name + " has invalid port references.");
    const patches = new Map();
    for (const patch of overrides) {
      must(patch && order.includes(patch.id) && !patches.has(patch.id),
        item.name + " overrides a port missing from its port list.");
      patches.set(patch.id, patch);
    }
    item.ports = order.map(id => {
      const source = inherited.get(id);
      const patch = patches.get(id);
      const value = field => patch && has(patch, field) ? patch[field] : source && catalogPortValue(source, field);
      const pipeId = value("pipeId");
      const diameter = pipes.get(pipeId)?.diameter;
      const unit = value("positionUnit");
      const coordinates = PORT_OFFSETS.map(field => convertPortMeasurement(value(field), unit, diameter, "diameters"));
      const depthUnit = value("depthUnit");
      const depth = { unit: depthUnit, value: convertPortMeasurement(value("depthValue"), depthUnit, diameter / 100, "percent") };
      const attachment = value("suggestedAttachmentId");
      return { id, name: value("name"), pipeId, connection: value("connection"), direction: value("direction"),
        position: { unit, coordinates }, depth, ...(attachment ? { suggestedAttachmentId: attachment } : {}) };
    });
    return item;
  }

  function resolveCatalog(type, list, pipes, migrateNames) {
    const definitions = new Map();
    for (const definition of list) {
      must(definition && isId(definition.id) && !definitions.has(definition.id), "Each catalog entry needs a unique ID.");
      must(!has(definition, "parentId") || isId(definition.parentId), "A catalog entry has an invalid parent ID.");
      definitions.set(definition.id, definition);
    }
    const resolved = new Map();
    for (const definition of list) {
      const chain = [];
      const seen = new Set();
      let current = definition;
      while (current && !resolved.has(current.id)) {
        must(!seen.has(current.id), "A catalog entry has a circular parent reference.");
        seen.add(current.id);
        chain.push(current);
        must(!current.parentId || definitions.has(current.parentId), "A catalog entry refers to a missing parent.");
        current = definitions.get(current.parentId);
      }
      while (chain.length) {
        const raw = chain.pop();
        const parent = resolved.get(raw.parentId);
        if (migrateNames && has(raw, "nameSuffix")) {
          if (!has(raw, "name")) {
            must(isText(parent?.name, 72) && isText(raw.nameSuffix, 24), "A catalog derivative has an invalid referenced name.");
            raw.name = nameWithSuffix(parent.name, raw.nameSuffix);
          }
          delete raw.nameSuffix;
        }
        must(isText(raw.name, 72) && !has(raw, "nameSuffix"), "Each catalog entry needs its own name.");
        resolved.set(raw.id, catalogEntity(type, raw, parent, pipes));
      }
    }
    return new Map(list.map(({ id }) => [id, resolved.get(id)]));
  }

  function validateSchema(schema, migrateNames = false) {
    must(schema && schema.type === SCHEMA && schema.version === VERSION, "This is not a supported plumbing schema file.");
    const maps = { catalogNames: new Map() };
    for (const type of TYPES) {
      must(Array.isArray(schema[type]) && schema[type].length <= 2500, "Invalid catalog list for " + type + ".");
      maps[type] = resolveCatalog(type, schema[type], maps.pipes, migrateNames);
    }
    const reservedNames = migrateNames ? new Set(TYPES.flatMap(type => schema[type].map(item => catalogNameKey(item.name)))) : null;
    for (const type of TYPES) {
      for (const definition of schema[type]) {
        const item = maps[type].get(definition.id);
        if (migrateNames && maps.catalogNames.has(catalogNameKey(item.name))) {
          item.name = definition.name = availableCatalogName(item.name, reservedNames);
          reservedNames.add(catalogNameKey(item.name));
        }
        const name = catalogNameKey(item.name);
        must(!maps.catalogNames.has(name), "Duplicate catalog name: " + item.name + ".");
        must(typeof item.description === "string" && item.description.length <= 1000, item.name + " has invalid remarks.");
        maps.catalogNames.set(name, { type, entity: item });
      }
    }
    for (const pipe of maps.pipes.values()) {
      must(positiveMm(pipe.diameter) && positiveMm(pipe.stock), pipe.name + " needs a diameter and stock length in positive whole millimeters.");
    }
    for (const attachment of maps.attachments.values()) {
      must(maps.pipes.has(attachment.pipeId) && has(CONNECTIONS, attachment.connection) && has(ATTACHMENT_SHAPES, attachment.shape),
        attachment.name + " needs a valid pipe size, connection and shape.");
    }
    for (const fitting of maps.fittings.values()) {
      must(["fundamental", "specialized"].includes(fitting.category) && has(SHAPES, fitting.shape), fitting.name + " has an invalid category or shape.");
      must(Array.isArray(fitting.ports) && fitting.ports.length > 0 && fitting.ports.length <= 8, fitting.name + " needs between one and eight ports.");
      const portIds = new Set();
      for (const port of fitting.ports) {
        const label = fitting.name + " · " + (port?.name || "port");
        must(port && isId(port.id) && !portIds.has(port.id) && isText(port.name, 42), label + " needs a unique port ID and name.");
        must(maps.pipes.has(port.pipeId) && has(DIRECTION, port.direction) && has(CONNECTIONS, port.connection), label + " has an invalid size, direction or connection.");
        const position = port.position;
        must(position && ["mm", "diameters"].includes(position.unit) && Array.isArray(position.coordinates) &&
          position.coordinates.length === 3 && position.coordinates.every(v => Number.isFinite(v) && Math.abs(v) <= 1e5 &&
            (position.unit === "diameters" || Number.isInteger(v))),
          label + " needs valid X, Y and Z offsets. Fixed offsets must be in whole millimeters.");
        const depth = port.depth;
        must(depth && ["mm", "percent"].includes(depth.unit) && Number.isFinite(depth.value) && depth.value >= 0 && depth.value <= 1e5 &&
          (depth.unit === "percent" || Number.isInteger(depth.value)),
          label + " needs a nonnegative insertion depth. Fixed depths must be in whole millimeters.");
        if (port.suggestedAttachmentId) {
          const attachment = maps.attachments.get(port.suggestedAttachmentId);
          must(attachment && compatible(
            { connection: port.connection, diameter: maps.pipes.get(port.pipeId).diameter },
            { connection: attachment.connection, diameter: maps.pipes.get(attachment.pipeId).diameter },
          ), label + " has an incompatible suggested attachment.");
        }
        portIds.add(port.id);
      }
      if (["coupler", "reducer", "elbow45", "elbow90", "threaded", "bend", "crossover"].includes(fitting.shape)) {
        must(fitting.ports.length >= 2, fitting.name + " needs at least two ports for this shape.");
      }
    }
    return maps;
  }

  function readSchema(schema) {
    const legacy = schema?.type === SCHEMA && LEGACY_VERSIONS.includes(schema.version);
    const legacyNames = legacy && schema.version < 4;
    const addValves = legacy && schema.version < 5;
    const migrateWallMixer = legacy && schema.version < 6;
    if (legacy) {
      const legacyLengths = schema.version === 1;
      const legacyPorts = schema.version < 3;
      schema = { ...clone(schema), version: VERSION };
      if (legacyLengths && Array.isArray(schema.pipes)) {
        for (const pipe of schema.pipes) {
          if (!pipe) continue;
          for (const field of ["diameter", "stock"]) {
            if (Number.isFinite(pipe[field]) && pipe[field] > 0 && pipe[field] <= 1e7) {
              pipe[field] = Math.max(1, roundMm(pipe[field]));
            }
          }
        }
      }
      if (legacyPorts && Array.isArray(schema.fittings)) {
        schema.fittings = schema.fittings.map(fitting => {
          if (!Array.isArray(fitting?.ports)) return fitting;
          if (legacyLengths) {
            for (const port of fitting.ports) {
              if (port?.position?.unit === "mm" && Array.isArray(port.position.coordinates)) {
                port.position.coordinates = port.position.coordinates.map(value => Number.isFinite(value) ? roundMm(value) : value);
              }
              if (port?.depth?.unit === "mm" && Number.isFinite(port.depth.value) && port.depth.value >= 0) {
                port.depth.value = roundMm(port.depth.value);
              }
            }
          }
          if (!fitting.parentId) return fitting;
          const { ports, ...definition } = fitting;
          return { ...definition, portOrder: ports.map(port => port?.id),
            portOverrides: ports.map(port => ({ id: port?.id,
              ...Object.fromEntries(PORT_FIELDS.map(field => [field, port ? catalogPortValue(port, field) ?? null : null])) })) };
        });
      }
    }
    const maps = validateSchema(schema, legacyNames);
    const fixtureSize = legacy && [...maps.pipes.values()].find(pipe => pipe.diameter === 20);
    if (addValves) {
      for (const shape of Object.keys(VALVES)) {
        if (!fixtureSize || schema.fittings.length >= 2500 || maps.fittings.has("fitting-" + shape)) continue;
        const name = availableCatalogName(SHAPES[shape], maps.catalogNames);
        schema.fittings.push(valveDefinition(shape, fixtureSize.id, name));
      }
    }
    if (fixtureSize && schema.attachments.length < 2500 && !maps.attachments.has("shower-20")) {
      const name = availableCatalogName(ATTACHMENT_SHAPES.shower, maps.catalogNames);
      schema.attachments.push(showerHeadDefinition(fixtureSize.id, name));
    }
    if (migrateWallMixer) {
      const mixer = schema.fittings.find(entry => entry.id === "fitting-mixer" && entry.shape === "mixer" && !entry.parentId);
      const defaults = templatePorts("mixer", "");
      const shower = mixer?.ports.find(port => port.id === "shower");
      // Update the old wall layout while allowing modified port geometry to keep its pose.
      if (shower?.direction === "0,0,1" && defaults.every(expected => {
        const port = mixer.ports.find(candidate => candidate.id === expected.id);
        return port?.connection === expected.connection && (port === shower || port.direction === expected.direction) &&
          port.position.unit === "mm" && port.position.coordinates.every((value, axis) => value === expected.position.coordinates[axis]);
      })) shower.direction = defaults.find(port => port.id === "shower").direction;
    }
    return schema;
  }

  function readProject(project) {
    if (project?.type !== PROJECT || !LEGACY_VERSIONS.includes(project.version)) {
      resolve(project);
      return project;
    }
    const converted = { ...clone(project), version: VERSION, schema: readSchema(project.schema) };
    resolve(converted, validateSchema(converted.schema), project.version === 1);
    return converted;
  }

  function portPositionMm(port, diameter) {
    const factor = port.position.unit === "diameters" ? diameter : 1;
    return port.position.coordinates.map(coordinate => roundMm(coordinate * factor));
  }

  function portDepthMm(port, diameter) {
    if (port.connection !== "socket") return 0;
    return roundMm(port.depth.value * (port.depth.unit === "percent" ? diameter / 100 : 1));
  }

  function localPorts(part, entity, maps) {
    if (part.kind === "pipe") {
      return ["start", "end"].map((portId, i) => ({
        id: portId, name: i ? "End" : "Start", diameter: entity.diameter, connection: "pipe", depth: 0,
        vector: [i ? 1 : -1, 0, 0],
      }));
    }
    return entity.ports.map(port => {
      const diameter = maps.pipes.get(port.pipeId).diameter;
      return {
        ...port, diameter, vector: DIRECTION[port.direction].vector,
        point: portPositionMm(port, diameter),
        depth: portDepthMm(port, diameter),
      };
    });
  }

  function fittingAxisCenter(ports) {
    const [first, ...rest] = ports;
    for (const port of rest) {
      const normal = cross(first.vector, port.vector);
      const denominator = dot(normal, normal);
      if (denominator < EPSILON ** 2) continue;

      // Two nonparallel port axes determine a candidate. Check concurrence in 3D.
      const alongFirst = dot(cross(sub(port.point, first.point), port.vector), normal) / denominator;
      const point = add(first.point, mul(first.vector, alongFirst));
      const concurrent = ports.every(({ point: mouth, vector }) => {
        const tolerance = Math.max(EPSILON, 16 * Number.EPSILON * (length(point) + length(mouth)));
        return length(cross(sub(point, mouth), vector)) <= tolerance;
      });
      return concurrent ? point : null;
    }
    return null;
  }

  function orientFitting(item, anchor, axis) {
    const inlet = item.ports.find(port => port.id === item.part.inlet);
    const rotate = rotation(mul(inlet.vector, -1), axis, item.part.roll);
    const center = sub(anchor, rotate(inlet.point));
    item.rotate = rotate;
    item.center = center;
    for (const port of item.ports) {
      port.point = add(center, rotate(port.point));
      // A snapped roll can produce a compound port direction. Connected parts follow that direction.
      port.vector = unit(rotate(port.vector));
    }
  }

  function resolveAnchor(definition, label) {
    must(definition && isId(definition.id) && Array.isArray(definition.position) && definition.position.length === 3 &&
      definition.position.every(positionMm),
      label + " needs X, Y, and Z coordinates in whole millimeters.");
    must(Array.isArray(definition.ports) && definition.ports.length > 0 && definition.ports.length <= 2000, label + " needs at least one start port.");
    const anchor = { definition, label, point: definition.position, ports: [] };
    const ids = new Set();
    for (const [index, port] of definition.ports.entries()) {
      const name = "Port " + (index + 1);
      must(port && isId(port.id) && !ids.has(port.id), label + " has an invalid or duplicate port ID.");
      must(Number.isInteger(port.separation) && port.separation >= 0 && port.separation <= 1e7,
        label + " · " + name + " needs a separation of zero or more whole millimeters.");
      must(has(DIRECTION, port.direction) && has(DIRECTION, port.offsetDirection), label + " · " + name + " needs two valid directions.");
      ids.add(port.id);
      anchor.ports.push({
        id: port.id, name, anchor, key: anchorKey(definition.id, port.id), depth: 0,
        direction: port.direction, vector: DIRECTION[port.direction].vector,
        point: add(anchor.point, mul(DIRECTION[port.offsetDirection].vector, port.separation)),
      });
    }
    return anchor;
  }

  function poseItem(item, pose, assigned) {
    const rotate = vector => rotateVector(pose.rotation, vector);
    const move = point => add(pose.position, rotate(point));
    for (const port of item.ports) {
      const attachment = assigned.get(port.key);
      if (attachment) {
        attachment.sideways = rotate(attachmentSide(port.vector));
        if (attachment.entity.shape === "shower") attachment.down = rotate([0, 0, -1]);
      }
      port.localVector = port.vector;
      port.vector = rotate(port.vector);
      port.point = move(port.point);
    }
    if (item.rotate) {
      const localRotation = item.rotate;
      item.rotate = vector => rotate(localRotation(vector));
      item.center = move(item.center);
      if (item.axisCenter) item.axisCenter = move(item.axisCenter);
    }
  }

  function fittingPipeLengths(start, end) {
    if (start?.item?.part.kind !== "fitting" || end?.item?.part.kind !== "fitting" || start.item === end.item ||
      start.connection !== "socket" || end.connection !== "socket" || start.diameter !== end.diameter) return null;
    const gap = sub(end.point, start.point);
    const distance = dot(gap, start.vector);
    const span = roundMm(distance);
    if (distance < 1 - EPSILON || !positiveMm(span) || length(cross(gap, start.vector)) > EPSILON ||
      length(add(start.vector, end.vector)) > EPSILON) return null;
    return { span, cut: span + start.depth + end.depth };
  }

  function resolve(project, maps = validateSchema(project?.schema), migrateLengths = false) {
    must(project?.type === PROJECT && project.version === VERSION && isText(project.name, 90), "This is not a supported layout project.");
    const { anchors = [], parts, attachments, layers: definitions = [DEFAULT_LAYER] } = project.layout || {};
    must(Array.isArray(parts) && parts.length <= 2000 && Array.isArray(attachments) && attachments.length <= 2000 &&
      Array.isArray(anchors) && anchors.length <= 2000, "Invalid project layout.");
    const layers = new Map();
    const layerNames = new Set();
    must(Array.isArray(definitions) && definitions.length <= 2000, "Invalid layout layers.");
    for (const layer of definitions) {
      must(layer && isId(layer.id) && isText(layer.name, 60) && typeof layer.visible === "boolean",
        "Each layer needs a name and a visibility setting.");
      const name = catalogNameKey(layer.name);
      must(!layers.has(layer.id) && !layerNames.has(name), "Duplicate layer name: " + layer.name + ".");
      layers.set(layer.id, layer);
      layerNames.add(name);
    }
    must(layers.has(DEFAULT_LAYER.id), "The layout needs a default layer.");
    const resolveLayer = (definition, label, fallback = DEFAULT_LAYER.id) => {
      const layerId = has(definition, "layerId") ? definition.layerId : fallback;
      must(layers.has(layerId), label + " refers to an unavailable layer.");
      return layerId;
    };
    const items = new Map();
    const ports = new Map();
    const startAnchors = new Map();
    const links = new Map();
    const assigned = new Map();
    const poses = new Map();
    const fittedPipes = [];
    const counts = { pipe: 0, fitting: 0 };
    let originAvailable = true;
    for (const [index, definition] of anchors.entries()) {
      const anchor = resolveAnchor(definition, "Anchor " + (index + 1));
      anchor.layerId = resolveLayer(definition, anchor.label);
      must(!startAnchors.has(definition.id), "A start anchor has a duplicate ID.");
      startAnchors.set(definition.id, anchor);
      for (const port of anchor.ports) ports.set(port.key, port);
    }
    for (const part of parts) {
      must(part && isId(part.id) && !items.has(part.id) && ["pipe", "fitting"].includes(part.kind), "A placed component has an invalid or duplicate ID.");
      const label = (part.kind === "pipe" ? "P" : "F") + String(++counts[part.kind]).padStart(2, "0");
      const entity = maps[part.kind === "pipe" ? "pipes" : "fittings"].get(part.entityId);
      must(entity, label + " refers to a catalog entry that is missing.");
      must(has(DIRECTION, part.direction) && Number.isInteger(part.roll) && part.roll >= 0 && part.roll < 8, label + " has an invalid orientation.");
      must(!has(part, "colour") || (part.kind === "pipe" && isPipeColour(part.colour)),
        label + " needs a pipe colour with R, G and B values from 0, 3, 6, 9, c or f.");
      const item = { part, entity, label, layerId: resolveLayer(part, label), ports: localPorts(part, entity, maps) };
      items.set(part.id, item);
      for (const port of item.ports) {
        port.key = key(part.id, port.id);
        port.item = item;
        ports.set(port.key, port);
      }
      const inlet = ports.get(key(part.id, inletOf(part)));
      must(inlet, label + " has no matching inlet on its catalog entry.");
      item.inlet = inlet;
      if (has(part, "endMount")) {
        must(part.kind === "pipe" && !has(part, "freeStart") && !has(part, "length"), label + " must get its length from its two sockets.");
        const sockets = [part.mount, part.endMount].map(mount => {
          must(mount && isId(mount.partId) && isId(mount.portId) && !has(mount, "anchorId"), label + " needs two fitting sockets.");
          const port = ports.get(mountKey(mount));
          must(port?.item?.part.kind === "fitting" && !links.has(port.key) && compatible(port, inlet),
            label + " needs two available fitting sockets of the same diameter as the pipe.");
          return port;
        });
        must(sockets[0].item !== sockets[1].item, label + " must connect two different fittings.");
        for (const [index, socket] of sockets.entries()) {
          const pipePort = item.ports[index];
          links.set(socket.key, pipePort);
          links.set(pipePort.key, socket);
        }
        fittedPipes.push(item);
        continue;
      }
      if (has(part, "freeStart")) {
        const pose = part.freeStart;
        must(part.mount === null && pose && isVector(pose.position, 3) &&
          pose.position.every(value => Math.abs(value) <= Number.MAX_SAFE_INTEGER) &&
          isUnitVector(pose.direction, 3) && isUnitVector(pose.rotation, 4), label + " has an invalid transform.");
        poses.set(part.id, { position: pose.position, direction: unit(pose.direction), rotation: unit(pose.rotation) });
        continue;
      }
      if (part.mount === null) {
        must(originAvailable, "Place additional runs at an anchor or an existing port.");
        originAvailable = false;
        continue;
      }
      const mount = part.mount;
      const usesAnchor = mount?.anchorId !== undefined;
      must(mount && isId(mount.portId) && (usesAnchor ? isId(mount.anchorId) && mount.partId === undefined :
        isId(mount.partId) && mount.partId !== part.id), label + " needs a parent connection.");
      const parent = ports.get(mountKey(mount));
      must(parent, label + " refers to an unavailable parent port.");
      const parentLabel = (parent.anchor || parent.item).label + " · " + parent.name;
      must(!links.has(parent.key), parentLabel + " is already in use.");
      // The anchor reserves its own start port and leaves the pipe or fitting inlet open.
      links.set(parent.key, inlet);
      if (!usesAnchor) {
        must(compatible(parent, inlet), parentLabel + " and " + label + " · " + inlet.name +
          " have incompatible sizes or connections (" + mm(parent.diameter) + " and " + mm(inlet.diameter) + ").");
        links.set(inlet.key, parent);
      }
    }

    for (const attachment of attachments) {
      const port = ports.get(key(attachment?.partId, attachment?.portId));
      const entity = maps.attachments.get(attachment?.entityId);
      must(port && entity && !links.has(port.key) && !assigned.has(port.key), "An attachment refers to a missing or occupied port or catalog entry.");
      const diameter = maps.pipes.get(entity.pipeId).diameter;
      must(compatible(port, { diameter, connection: entity.connection }), entity.name + " is incompatible with " + port.item.label + " · " + port.name + ".");
      const part = { ...attachment, id: port.key, kind: "attachment", mount: { partId: attachment.partId, portId: attachment.portId } };
      const label = "A" + String(assigned.size + 1).padStart(2, "0");
      assigned.set(port.key, { part, label, ports: [], port, entity, diameter, layerId: resolveLayer(attachment, entity.name, port.item.layerId) });
    }

    for (const item of items.values()) {
      const { part, label, entity } = item;
      if (part.endMount) continue;
      const parent = part.mount && ports.get(mountKey(part.mount));
      const axis = parent?.vector || poses.get(part.id)?.direction || DIRECTION[part.direction].vector;
      const anchor = parent ? parent.point : ORIGIN.point;
      item.mountAxis = axis;
      item.runRootId = parent?.item?.runRootId || part.id;
      if (part.kind === "pipe") {
        const [start, end] = item.ports;
        item.startDepth = links.get(start.key)?.depth || 0;
        item.endDepth = links.get(end.key)?.depth || 0;
        const depth = item.startDepth + item.endDepth;
        must(part.length && ["span", "cut"].includes(part.length.mode), label + " needs a length in whole millimeters.");
        const exposed = part.length.mode === "span";
        if (migrateLengths && Number.isFinite(part.length.value) && part.length.value > 0 && part.length.value <= 1e7) {
          const minimum = exposed ? 1 : depth + 1;
          const maximum = exposed ? entity.stock - depth : entity.stock;
          const rounded = roundMm(part.length.value);
          const fitted = Math.max(minimum, Math.min(rounded, maximum));
          // Separate socket rounding can shift an existing cut right at the stock limit.
          part.length.value = minimum <= maximum && Math.abs(fitted - part.length.value) <= 2 ? fitted : rounded;
        }
        must(positiveMm(part.length.value), label + " needs a positive length in whole millimeters.");
        item.span = exposed ? part.length.value : part.length.value - depth;
        item.cut = item.span + depth;
        must(item.span >= 1, label + " needs at least 1 mm exposed after socket insertion (" + mm(depth) + ").");
        must(item.cut <= entity.stock, label + " cut length " + mm(item.cut) + " exceeds " + entity.name + " stock (" + mm(entity.stock) + ").");
        start.point = anchor;
        end.point = add(anchor, mul(axis, item.span));
        start.vector = mul(axis, -1);
        end.vector = axis;
      } else {
        const axisCenter = fittingAxisCenter(item.ports);
        orientFitting(item, anchor, axis);
        item.axisCenter = axisCenter ? add(item.center, item.rotate(axisCenter)) : null;
      }
    }
    // Build socket connections in the run's original frame before rotating the assembly.
    if (poses.size) {
      for (const item of items.values()) {
        const pose = poses.get(item.runRootId);
        if (pose) poseItem(item, pose, assigned);
      }
    }
    for (const item of fittedPipes) {
      const [start, end] = item.ports;
      const [startSocket, endSocket] = item.ports.map(port => links.get(port.key));
      const fitted = fittingPipeLengths(startSocket, endSocket);
      must(fitted, item.label + " needs two matching sockets on the same axis facing each other.");
      must(fitted.cut <= item.entity.stock, item.label + " cut length " + mm(fitted.cut) + " exceeds " +
        item.entity.name + " stock (" + mm(item.entity.stock) + ").");
      Object.assign(item, fitted, { startDepth: startSocket.depth, endDepth: endSocket.depth });
      for (const [port, socket] of [[start, startSocket], [end, endSocket]]) {
        port.point = socket.point;
        port.vector = mul(socket.vector, -1);
      }
    }
    for (const item of assigned.values()) items.set(item.part.id, item);
    const open = [...ports.values()].filter(port => port.item && !links.has(port.key) && !assigned.has(port.key));
    const starts = [...ports.values()].filter(port => port.anchor && !links.has(port.key));
    const targets = [...(originAvailable ? [ORIGIN] : []), ...starts, ...open];
    return { items, ports, links, assigned, open, targets, anchors: startAnchors, originAvailable, maps, layers };
  }

  function visibleScene(scene) {
    if ([...scene.layers.values()].every(layer => layer.visible)) return scene;
    const visible = entry => scene.layers.get(entry.layerId).visible;
    const filter = map => new Map([...map].filter(([, entry]) => visible(entry)));
    const portVisible = port => port === ORIGIN || visible(port.item || port.anchor);
    return { ...scene, items: filter(scene.items), anchors: filter(scene.anchors), assigned: filter(scene.assigned),
      open: scene.open.filter(portVisible), targets: scene.targets.filter(portVisible) };
  }

  function pipeFittingDistance(pipe, links) {
    const [start, end] = pipe.ports.map(port => links.get(port.key)?.item);
    const distance = start?.axisCenter && end?.axisCenter ? length(sub(end.axisCenter, start.axisCenter)) : null;
    return { start, end, distance };
  }

  function transformRoots(scene, partId, scope) {
    const selected = scene.items.get(partId);
    if (scope === "branch") return [selected];

    const roots = new Set();
    const visited = new Set([selected]);
    for (const item of visited) {
      if (item.runRootId) roots.add(scene.items.get(item.runRootId));
      for (const port of item.ports) {
        const neighbor = scene.links.get(port.key)?.item;
        if (neighbor) visited.add(neighbor);
      }
    }
    return [...roots];
  }

  function transformProject(project, scene, partId, { scope, position, rotation }) {
    must(isVector(position, 3) && position.every(positionMm), "Enter translation in whole millimeters.");
    must(isUnitVector(rotation, 4), "Choose a valid rotation.");
    const selected = scene.items.get(partId);
    must(selected?.runRootId || selected?.part.endMount, "Select a pipe or fitting to transform.");
    const branch = scope === "branch";
    if (branch) {
      must(selected.runRootId, "Move the connected run to transform a fitted pipe.");
      const downstream = new Set([partId]);
      for (const part of project.layout.parts) {
        if (!part.endMount && downstream.has(part.mount?.partId)) downstream.add(part.id);
      }
      const crossesFittedPipe = project.layout.parts.some(part => part.endMount &&
        downstream.has(part.mount.partId) !== downstream.has(part.endMount.partId));
      must(!crossesFittedPipe, "A fitted pipe joins this branch to another part of the run. Move the connected run or remove the fitted pipe first.");
    }
    const pivot = selected.inlet.point;
    const upstream = branch && selected.part.mount?.partId && scene.ports.get(mountKey(selected.part.mount));
    const placements = new Map(transformRoots(scene, partId, scope).map(root => [root.part.id, {
      position: add(add(pivot, position), rotateVector(rotation, sub(root.inlet.point, pivot))),
      direction: root.mountAxis,
      rotation: composeRotation(rotation, scene.items.get(root.runRootId).part.freeStart?.rotation || IDENTITY_ROTATION),
    }]));

    const parts = project.layout.parts.map(part => {
      const freeStart = placements.get(part.id);
      const adjusted = freeStart ? { ...part, mount: null, freeStart } : part;
      if (!upstream || part.length?.mode !== "cut") return adjusted;
      // Releasing a socket changes the cut length while leaving the exposed span in place.
      const removedDepth = freeStart ? upstream.depth : part.id === upstream.item.part.id ? selected.inlet.depth : 0;
      return removedDepth ? { ...adjusted, length: { mode: "cut", value: part.length.value - removedDepth } } : adjusted;
    });
    return { ...project, layout: { ...project.layout, parts } };
  }

  function report(scene) {
    const pipes = [];
    const fittings = new Map();
    const attachments = new Map();
    let cut = 0;
    let span = 0;
    let stock = 0;
    let fittingCount = 0;
    const increment = (collection, entity) => collection.set(entity.id, { entity, count: (collection.get(entity.id)?.count || 0) + 1 });
    for (const item of scene.items.values()) {
      if (item.part.kind === "pipe") {
        pipes.push(item);
        cut += item.cut;
        span += item.span;
        stock += item.entity.stock;
      } else if (item.part.kind === "fitting") {
        increment(fittings, item.entity);
        fittingCount++;
      }
    }
    for (const { entity } of scene.assigned.values()) increment(attachments, entity);
    return { pipes, fittings: [...fittings.values()], attachments: [...attachments.values()], cut, span, stock,
      pipeCount: pipes.length, fittingCount, attachmentCount: scene.assigned.size };
  }

  function references(project, type, entityId, maps = validateSchema(project.schema)) {
    const uses = [];
    const { layout } = project;
    for (const derivative of maps[type].values()) {
      if (derivative.parentId === entityId) uses.push(derivative.name + " (derived entry)");
    }
    if (type === "pipes" || type === "fittings") {
      const count = layout.parts.filter(part => part.kind === (type === "pipes" ? "pipe" : "fitting") && part.entityId === entityId).length;
      if (count) uses.push(count + (count === 1 ? " placed component" : " placed components"));
    }
    if (type === "pipes") {
      for (const fitting of maps.fittings.values()) if (fitting.ports.some(port => port.pipeId === entityId)) uses.push(fitting.name);
      for (const attachment of maps.attachments.values()) if (attachment.pipeId === entityId) uses.push(attachment.name);
    }
    if (type === "attachments") {
      const count = layout.attachments.filter(attachment => attachment.entityId === entityId).length;
      if (count) uses.push(count + (count === 1 ? " installed attachment" : " installed attachments"));
      for (const fitting of maps.fittings.values()) if (fitting.ports.some(port => port.suggestedAttachmentId === entityId)) uses.push(fitting.name);
    }
    return uses;
  }

  function removalIds(scene, partId, portId) {
    const item = scene.items.get(partId);
    must(item, "Select a pipe or fitting to remove.");
    const result = new Set([partId]);
    if (!portId) return result;

    const neighbor = scene.links.get(key(partId, portId))?.item;
    must(neighbor, "Choose a port connected to a pipe or fitting.");
    const pending = [neighbor];
    result.add(neighbor.part.id);
    while (pending.length) {
      for (const port of pending.pop().ports) {
        const next = scene.links.get(port.key)?.item;
        if (!next || result.has(next.part.id)) continue;
        result.add(next.part.id);
        pending.push(next);
      }
    }
    return result;
  }

  function removeParts(project, scene, removed) {
    const parts = project.layout.parts.filter(part => !removed.has(part.id)).map(part => {
      const item = scene.items.get(part.id);
      if (part.endMount) {
        const startGone = removed.has(part.mount.partId);
        const endGone = removed.has(part.endMount.partId);
        if (!startGone && !endGone) return part;
        const { endMount, ...remaining } = part;
        const length = { mode: "span", value: item.span };
        if (!startGone || !endGone) return { ...remaining, mount: startGone ? endMount : part.mount, length };
        return { ...remaining, mount: null, length, freeStart: {
          position: item.inlet.point, direction: mul(item.inlet.vector, -1), rotation: IDENTITY_ROTATION,
        } };
      }
      let remaining = part;
      if (removed.has(part.mount?.partId)) {
        const root = scene.items.get(item.runRootId);
        const freeStart = { position: item.inlet.point, direction: item.mountAxis,
          rotation: root.part.freeStart?.rotation || IDENTITY_ROTATION };
        remaining = { ...part, mount: null, freeStart };
      }
      if (part.kind === "pipe" && part.length.mode === "cut") {
        // Keep surviving endpoints fixed when a socket disappears.
        const releasedDepth = item.ports.reduce((total, port) => {
          const linked = scene.links.get(port.key);
          return total + (removed.has(linked?.item?.part.id) ? linked.depth : 0);
        }, 0);
        if (releasedDepth) remaining = { ...remaining, length: { mode: "cut", value: part.length.value - releasedDepth } };
      }
      return remaining;
    });
    const attachments = project.layout.attachments.filter(attachment =>
      !removed.has(attachment.partId) && !removed.has(key(attachment.partId, attachment.portId)));
    return { ...project, layout: { ...project.layout, parts, attachments } };
  }

  // Tube diameters are whole millimeters. Rendering a diameter uses half its width on each side.
  const modelRadius = (diameter, radiusRatio) => Math.max(1, roundMm(diameter * radiusRatio * 2)) / 2;

  function valveBody(item, body, size) {
    const { entity, ports, rotate } = item;
    const [hot, cold, shower, spout] = ["hot", "cold", "shower", "spout"].map(id => ports.find(port => port.id === id));
    if (!hot || !cold || !shower || (entity.shape === "diverter" && !spout)) return null;

    const middle = lerp(hot.point, cold.point, 0.5);
    const forward = rotate([1, 0, 0]);
    const up = rotate([0, 0, 1]);
    const depth = mul(forward, roundMm(size * 1.55));
    const hub = add(middle, depth);
    const valve = modelRadius(size, 0.82);
    const outlet = port => {
      const neck = sub(port.point, mul(port.vector, roundMm(port.diameter * 0.65)));
      return body([hub, add(neck, depth), neck, port.point], modelRadius(port.diameter, 0.56));
    };
    const control = (start, end, radius) => ({ points: [start, end], radius, style: "thread" });
    const extraPorts = ports.filter(port => ![hot, cold, shower, entity.shape === "diverter" ? spout : null].includes(port))
      .map(port => body([port.point, hub], modelRadius(port.diameter, 0.63)));

    if (entity.shape === "diverter") {
      const stem = add(hub, mul(forward, roundMm(size * 0.56)));
      const button = add(stem, mul(forward, roundMm(size * 0.25)));
      const spoutBranch = body([middle, spout.point], modelRadius(spout.diameter, 0.82), modelRadius(spout.diameter, 0.56));
      return [
        body([hot.point, middle, cold.point], valve), spoutBranch,
        body([middle, stem], valve), outlet(shower), control(stem, button, modelRadius(size, 1)), ...extraPorts,
      ];
    }

    const hotBody = add(hot.point, depth);
    const coldBody = add(cold.point, depth);
    const showerBody = dot(shower.vector, forward) < -1 + EPSILON ?
      body([hub, add(shower.point, depth), shower.point], modelRadius(shower.diameter, 0.56)) : outlet(shower);
    const tapBend = add(hub, mul(forward, roundMm(size * 1.85)));
    const tapMouth = sub(tapBend, mul(up, roundMm(size * 0.73)));
    const handle = add(hub, mul(up, roundMm(size * 1.05)));
    const handleTop = add(handle, mul(up, roundMm(size * 0.24)));
    return [
      body([hot.point, hotBody], valve), body([hotBody, coldBody], valve), body([coldBody, cold.point], valve),
      showerBody, body([hub, tapBend, tapMouth], modelRadius(size, 0.57)),
      body([hub, handle], modelRadius(size, 0.42)), control(handle, handleTop, modelRadius(size, 0.72)), ...extraPorts,
    ];
  }

  function tubesForItem(item) {
    if (item.part.kind === "attachment") return tubesForAttachment(item);
    if (item.part.kind === "pipe") {
      return [{ points: item.ports.map(port => port.point), radius: item.entity.diameter / 2, style: "pipe", hollow: true, colour: item.part.colour }];
    }
    const { ports, center, entity } = item;
    const maxSize = Math.max(...ports.map(port => port.diameter));
    const [first, second, ...rest] = ports;
    const body = (points, radius, endRadius = radius) => ({ points, radius, endRadius, style: "fitting" });
    const segments = [];
    const shape = entity.shape;
    const valve = has(VALVES, shape) && valveBody(item, body, maxSize);
    if (valve) {
      segments.push(...valve);
    } else if (["coupler", "reducer"].includes(shape) && second) {
      segments.push(body([first.point, second.point], modelRadius(first.diameter, 0.62), modelRadius(second.diameter, 0.62)));
    } else if (shape === "bend" && second) {
      const tangency = roundMm(length(sub(first.point, second.point)) * 0.39052);
      const c1 = sub(first.point, mul(first.vector, tangency));
      const c2 = sub(second.point, mul(second.vector, tangency));
      const points = Array.from({ length: 19 }, (_, i) => {
        const t = i / 18;
        return lerp(lerp(lerp(first.point, c1, t), lerp(c1, c2, t), t), lerp(lerp(c1, c2, t), lerp(c2, second.point, t), t), t);
      });
      segments.push(body(points, modelRadius(first.diameter, 0.63), modelRadius(second.diameter, 0.63)));
    } else if (shape === "crossover" && second) {
      const above = item.rotate([0, 0, 1]);
      const height = roundMm(maxSize * 1.85);
      const points = Array.from({ length: 21 }, (_, i) => {
        const t = i / 20;
        return add(lerp(first.point, second.point, t), mul(above, Math.sin(t * Math.PI) ** 2 * height));
      });
      segments.push(body(points, modelRadius(first.diameter, 0.63), modelRadius(second.diameter, 0.63)));
    } else {
      for (const port of ports) {
        const bodyEnd = shape === "cap" ? sub(port.point, mul(port.vector, Math.max(1, roundMm(port.diameter * 0.48)))) : center;
        segments.push(body([port.point, bodyEnd], modelRadius(port.diameter, 0.63)));
      }
      if (ports.length > 1) segments.push({ point: center, radius: modelRadius(maxSize, 0.625), style: "fitting" });
    }
    if (["coupler", "reducer", "bend", "crossover"].includes(shape)) {
      for (const port of rest) segments.push(body([port.point, center], modelRadius(port.diameter, 0.63)));
    }
    for (const port of ports) {
      const d = port.diameter;
      const collar = (startRatio, endRatio, radiusRatio, style = "collar", hollow = false) => {
        const start = roundMm(d * startRatio);
        const end = roundMm(d * endRatio);
        if (start === end) return;
        segments.push({
          points: [sub(port.point, mul(port.vector, start)), sub(port.point, mul(port.vector, end))],
          radius: modelRadius(d, radiusRatio), style, hollow,
        });
      };
      const threaded = ["male", "female"].includes(port.connection);
      collar(0, 0.31, 0.72, threaded ? "thread" : "collar", true);
      collar(0.31, 0.415, 0.67);
      if (threaded) collar(0.12, 0.165, 0.75, "thread");
    }
    return segments;
  }

  function pointSignature(point) {
    // Ignore floating-point drift from rotating the same whole-millimeter geometry.
    return point.map(coordinate => Number(coordinate.toFixed(6)));
  }

  function tubeSignature(tube) {
    if (tube.point) return JSON.stringify([tube.style, tube.radius, pointSignature(tube.point)]);
    const points = tube.points.map(pointSignature);
    const endRadius = tube.endRadius ?? tube.radius;
    const forward = JSON.stringify([tube.style, !!tube.hollow, tube.radius, endRadius, points]);
    const reversed = JSON.stringify([tube.style, !!tube.hollow, endRadius, tube.radius, points.reverse()]);
    return forward < reversed ? forward : reversed;
  }

  function fittingSignature(item, defaultNames, connectedPorts) {
    const ports = item.ports.map((port, index) => {
      const definition = item.entity.ports[index];
      return JSON.stringify([
        port.id === item.part.inlet, connectedPorts?.has(port.id) ? port.id : "",
        has(VALVES, item.entity.shape) ? port.id : port.name === defaultNames.get(port.id) ? "" : port.name,
        port.pipeId, port.connection, definition.depth.unit, definition.depth.value,
        definition.position.unit, port.suggestedAttachmentId || "", pointSignature(port.point), pointSignature(port.vector),
      ]);
    }).sort();
    return JSON.stringify([ports, tubesForItem(item).map(tubeSignature).sort()]);
  }

  function fittingOrientations(entity, maps, axis, { source, inlet, preferredRoll, connectedPorts, equivalentInlets } = {}) {
    const ports = localPorts({ kind: "fitting" }, entity, maps);
    const defaultNames = new Map(templatePorts(entity.shape, "").map(port => [port.id, port.name]));
    const rolls = Array.from({ length: 8 }, (_, i) => i);
    if (preferredRoll !== undefined) rolls.unshift(...rolls.splice(preferredRoll, 1));
    const seen = new Map();
    const groups = [];
    for (const port of ports) {
      if ((inlet && port.id !== inlet) || (source?.item && !compatible(source, port))) continue;
      const unique = [];
      for (const roll of rolls) {
        const item = { entity, part: { kind: "fitting", inlet: port.id, roll }, ports: ports.map(local => ({ ...local })) };
        orientFitting(item, ORIGIN.point, axis);
        const signature = fittingSignature(item, defaultNames, connectedPorts);
        const equivalent = seen.get(signature);
        if (equivalent) {
          if (port.id !== equivalent) equivalentInlets?.set(port.id, equivalent);
          continue;
        }
        seen.set(signature, port.id);
        unique.push(roll);
      }
      if (unique.length) groups.push({ inlet: port.id, rolls: unique.sort((a, b) => a - b) });
    }
    return groups;
  }

  function fittingPortGroups(entity, maps) {
    const equivalentInlets = new Map();
    fittingOrientations(entity, maps, DIRECTION[ORIGIN_DIRECTION].vector, { equivalentInlets });
    const groups = new Map();
    for (const port of entity.ports) {
      let first = port.id;
      while (equivalentInlets.has(first)) first = equivalentInlets.get(first);
      if (!groups.has(first)) groups.set(first, []);
      groups.get(first).push(port.id);
    }
    return [...groups.values()];
  }

  function attachmentSide(direction) {
    return Math.abs(direction[2]) > 0.9 ? [1, 0, 0] : [0, 0, -1];
  }

  function tubesForAttachment({ port, entity, diameter: d, sideways = attachmentSide(port.vector), down = [0, 0, -1] }) {
    const start = port.point;
    const direction = port.vector;
    const tube = (a, b, radiusRatio) => ({ points: [a, b], radius: modelRadius(d, radiusRatio), style: "attachment" });
    if (entity.shape === "shower") {
      const arm = add(start, mul(direction, roundMm(d * 3.6)));
      const returnBend = dot(direction, down) < -0.9;
      const neck = returnBend ? add(arm, mul(sideways, roundMm(d * 3.1))) : arm;
      const crown = add(neck, mul(down, roundMm(d * 0.6)));
      const face = add(crown, mul(down, roundMm(d * 0.5)));
      const rim = add(face, mul(down, roundMm(d * 0.2)));
      const shoulder = tube(crown, face, 1.1);
      shoulder.endRadius = modelRadius(d, 2.15);
      return [tube(start, arm, 0.4), ...(returnBend ? [tube(arm, neck, 0.4)] : []),
        tube(neck, crown, 0.48), shoulder, tube(face, rim, 2.15)];
    }
    const elbow = add(start, mul(direction, roundMm(d * 1.7)));
    const end = add(elbow, mul(sideways, roundMm(d * 1.15)));
    const segments = [tube(start, elbow, 0.52), { point: elbow, radius: modelRadius(d, 0.59), style: "attachment" }];
    if (entity.shape === "tap") {
      const top = add(elbow, mul(sideways, -roundMm(d * 0.85)));
      const lever = unit(cross(direction, sideways));
      const halfLever = roundMm(d * 1.26) / 2;
      segments.push(tube(elbow, end, 0.48), tube(elbow, top, 0.2),
        tube(sub(top, mul(lever, halfLever)), add(top, mul(lever, halfLever)), 0.19));
    }
    return segments;
  }

  function tubeBounds(tubes) {
    const minimum = [Infinity, Infinity, Infinity];
    const maximum = [-Infinity, -Infinity, -Infinity];
    for (const tube of tubes) {
      const radius = Math.max(tube.radius, tube.endRadius ?? 0);
      for (const point of tube.points || [tube.point]) {
        for (let i = 0; i < 3; i++) {
          minimum[i] = Math.min(minimum[i], point[i] - radius);
          maximum[i] = Math.max(maximum[i], point[i] + radius);
        }
      }
    }
    return tubes.length ? { minimum, maximum } : null;
  }

  function bounds(scene, boxes = [...scene.items.values()].map(item => tubeBounds(tubesForItem(item)))) {
    const minimum = [Infinity, Infinity, Infinity];
    const maximum = [-Infinity, -Infinity, -Infinity];
    const include = (low, high) => {
      for (let axis = 0; axis < 3; axis++) {
        minimum[axis] = Math.min(minimum[axis], low[axis]);
        maximum[axis] = Math.max(maximum[axis], high[axis]);
      }
    };
    for (const box of boxes) if (box) include(box.minimum, box.maximum);
    for (const anchor of scene.anchors.values()) {
      include(anchor.point, anchor.point);
      for (const port of anchor.ports) include(port.point, port.point);
    }
    return Number.isFinite(minimum[0]) ? { minimum, maximum } : { minimum: [-380, -380, -50], maximum: [380, 380, 50] };
  }

  function segmentDistance(a, b, c, d) {
    const u = sub(b, a), v = sub(d, c), w = sub(a, c);
    const uu = dot(u, u), vv = dot(v, v), uv = dot(u, v), uw = dot(u, w), vw = dot(v, w);
    const clamp = t => Math.max(0, Math.min(1, t));
    const divisor = uu * vv - uv * uv;
    const s = divisor > EPSILON ? clamp((uv * vw - vv * uw) / divisor) : 0;
    const t = clamp((uv * s + vw) / vv);
    const closest = clamp((uv * t - uw) / uu);
    return length(sub(lerp(a, b, closest), lerp(c, d, t)));
  }

  function pipeClearances(scene, max = 20) {
    const pipes = [...scene.items.values()].filter(item => item.part.kind === "pipe");
    const warnings = [];
    for (const [i, pipe] of pipes.entries()) {
      const [a, b] = pipe.ports.map(port => port.point);
      for (let j = i + 1; j < pipes.length; j++) {
        const other = pipes[j];
        const [c, d] = other.ports.map(port => port.point);
        const radiusSum = (pipe.entity.diameter + other.entity.diameter) / 2;
        if (a.some((_, axis) =>
          Math.min(a[axis], b[axis]) >= Math.max(c[axis], d[axis]) + radiusSum ||
          Math.min(c[axis], d[axis]) >= Math.max(a[axis], b[axis]) + radiusSum)) continue;
        if (segmentDistance(a, b, c, d) >= radiusSum - EPSILON) continue;
        warnings.push(pipe.label + " and " + other.label + " may overlap.");
        if (warnings.length >= max) return warnings;
      }
    }
    return warnings;
  }

  globalThis.Pipework = {
    math, DIRECTIONS, DIRECTION, ORIGIN_DIRECTION, CONNECTIONS, connectionLabel, SHAPES, ATTACHMENT_SHAPES, ORIGIN, TYPES, PROJECT, SCHEMA,
    CATALOG_FIELDS, PORT_FIELDS, PORT_OFFSETS, catalogEntity, catalogPortValue, catalogNameKey, availableCatalogName,
    IDENTITY_ROTATION, rotateStep, transformProject, transformRoots, DEFAULT_LAYER, COLOUR_DIGITS, isPipeColour, visibleScene,
    id, clone, key, anchorKey, mountKey, number, mm, roundMm, positionMm, templatePorts, starterSchema, blankProject, exampleProject, compatible, resolveAnchor,
    readSchema, readProject, portPositionMm, portDepthMm, validateSchema, resolve, report, references, removalIds, removeParts, pipeFittingDistance, fittingPipeLengths,
    tubesForItem, tubeBounds, fittingOrientations, fittingPortGroups, bounds, pipeClearances,
  };
})();
