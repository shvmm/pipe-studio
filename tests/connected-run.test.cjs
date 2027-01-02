"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
require("../model.js");

const M = Pipework;
const forward = "1,0,0";
const backward = "-1,0,0";
const fitting = (id, shape, mount, direction = forward) => ({
  id, kind: "fitting", entityId: "fitting-" + shape, inlet: "in", direction, roll: 0, mount,
});
const socket = (partId, portId = "out") => ({ partId, portId });
const assertPoint = (actual, expected) => {
  assert.ok(M.math.length(M.math.sub(actual, expected)) < 1e-7, `Expected ${expected}, got ${actual}`);
};

function projectWithFittedPipe() {
  const project = M.blankProject();
  project.layout.anchors.push({
    id: "right-anchor", position: [700, 0, 0],
    ports: [{ id: "start", direction: backward, offsetDirection: backward, separation: 0 }],
  });
  project.layout.parts.push(
    { id: "base", kind: "pipe", entityId: "pipe-32", direction: forward, roll: 0, mount: null,
      length: { mode: "cut", value: 150 } },
    fitting("left", "coupler", socket("base", "end")),
    fitting("right", "coupler", { anchorId: "right-anchor", portId: "start" }, backward),
    { id: "bridge", kind: "pipe", entityId: "pipe-32", direction: forward, roll: 0,
      mount: socket("left"), endMount: socket("right") },
    { ...fitting("independent", "bend", null),
      freeStart: { position: [0, 400, 0], direction: [1, 0, 0], rotation: M.IDENTITY_ROTATION } },
  );
  return project;
}

test("moving from a fitted pipe moves both runs and preserves both lengths", () => {
  const project = projectWithFittedPipe();
  const before = M.resolve(project);
  const position = [93, -64, 32];
  const moved = M.transformProject(project, before, "bridge", { scope: "run", position, rotation: M.IDENTITY_ROTATION });
  const after = M.resolve(moved);

  for (const id of ["base", "left", "right", "bridge"]) {
    for (const [index, port] of before.items.get(id).ports.entries()) {
      assertPoint(after.items.get(id).ports[index].point, M.math.add(port.point, position));
    }
  }
  assertPoint(after.items.get("independent").inlet.point, before.items.get("independent").inlet.point);
  assert.equal(after.items.get("bridge").cut, before.items.get("bridge").cut);
  assert.equal(after.items.get("bridge").span, before.items.get("bridge").span);
  assert.ok(after.targets.some(port => port.anchor?.definition.id === "right-anchor"));
});

test("rotating from a fitting composes a rigid rotation across fitted links", () => {
  const project = projectWithFittedPipe();
  const before = M.resolve(project);
  const spin = M.rotateStep(M.IDENTITY_ROTATION, 2, 1);
  const position = [27, 0, 0];
  const options = { scope: "run", position, rotation: spin };
  const moved = M.transformProject(project, before, "left", options);
  const turned = M.resolve(moved);
  const pivot = before.items.get("left").inlet.point;

  for (const id of ["base", "left", "right", "bridge"]) {
    for (const [index, port] of before.items.get(id).ports.entries()) {
      const [x, y, z] = M.math.sub(port.point, pivot);
      const rotated = [(x - y) / Math.SQRT2, (x + y) / Math.SQRT2, z];
      assertPoint(turned.items.get(id).ports[index].point, M.math.add(M.math.add(pivot, position), rotated));
    }
  }
  const twice = M.resolve(M.transformProject(moved, turned, "left", options));
  assertPoint(twice.items.get("bridge").ports[1].vector, [0, 1, 0]);
  assert.equal(twice.items.get("bridge").cut, before.items.get("bridge").cut);
});

test("a branch cannot stretch a fitted pipe, and an unbridged branch can still detach", () => {
  const project = projectWithFittedPipe();
  const options = { scope: "branch", position: [50, 0, 0], rotation: M.IDENTITY_ROTATION };
  assert.throws(() => M.transformProject(project, M.resolve(project), "left", options), /Move the connected run/);

  project.layout.parts = project.layout.parts.filter(part => part.id !== "bridge");
  const before = M.resolve(project);
  const after = M.resolve(M.transformProject(project, before, "left", options));
  assert.equal(after.items.get("left").part.mount, null);
  assert.equal(after.items.get("base").span, before.items.get("base").span);
  assertPoint(after.items.get("left").inlet.point, M.math.add(before.items.get("left").inlet.point, options.position));
});
