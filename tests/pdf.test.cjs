"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
require("../model.js");
require("../viewport.js");
require("../pdf.js");

const M = Pipework;
const layerName = name => "<FEFF" + Buffer.from(name, "utf16le").swap16().toString("hex") + ">";

function inspect(bytes) {
  const pdf = Buffer.from(bytes).toString("ascii");
  const objects = new Map([...pdf.matchAll(/^(\d+) 0 obj\n([\s\S]*?)\nendobj$/gm)]
    .map(([, id, value]) => [id, value]));
  const root = [...objects.values()].find(value => value.includes("/Type /Catalog"));
  const pages = [...objects.values()].filter(value => value.startsWith("<< /Type /Page "));
  const contents = page => objects.get(page.match(/\/Contents (\d+) 0 R/)[1]);
  const groups = name => [...objects].filter(([, value]) => value === "<< /Type /OCG /Name " + layerName(name) + " >>")
    .map(([id]) => id + " 0 R");
  const properties = [...pages[0].match(/\/Properties << ([^>]*) >>/)[1].matchAll(/\/(\w+) (\d+) 0 R/g)];
  const markedContent = [...contents(pages[0]).matchAll(/\/OC \/(\w+) BDC\n([\s\S]*?)\nEMC/g)];
  function blocks(named, control) {
    const controls = groups(control);
    const keys = properties.filter(([, , id]) =>
      controls.some(ref => objects.get(id) === "<< /Type /OCMD /OCGs [" + named + " " + ref + "] /P /AllOn >>"))
      .map(([, name]) => name);
    return markedContent.filter(([, name]) => keys.includes(name)).map(([, , commands]) => commands);
  }
  return { root, pages, contents, groups, blocks };
}

function layeredProject() {
  const project = M.exampleProject();
  project.layout.layers = [
    M.DEFAULT_LAYER,
    { id: "hot", name: "Hot (新) 🔥", visible: true },
    { id: "cold", name: "Cold supply", visible: false },
    { id: "other", name: "Pipes", visible: true },
  ];
  const part = id => project.layout.parts.find(part => part.id === id);
  Object.assign(part("p1"), { layerId: "hot", colour: "#F30" });
  Object.assign(part("p2"), { layerId: "cold", colour: "#36c" });
  part("f6").layerId = "cold";
  project.layout.attachments.push({ partId: "f6", portId: "out", entityId: "tap-20", layerId: "other" });
  return project;
}

test("PDF carries named project layers and their visibility alongside independent drawing controls", () => {
  const project = layeredProject();
  const pdf = inspect(M.createPdf(project));
  const [defaultLayer] = pdf.groups("Default");
  const [hot] = pdf.groups("Hot (新) 🔥");
  const [cold] = pdf.groups("Cold supply");
  const [projectPipes, pipeControl] = pdf.groups("Pipes");
  assert.ok([defaultLayer, hot, cold, projectPipes, pipeControl].every(Boolean));
  assert.ok(pdf.root.includes("/BaseState /ON /OFF [" + cold + "]"));
  assert.ok(pdf.root.includes("/Order [[(Project layers) " + [defaultLayer, hot, cold, projectPipes].join(" ") +
    "] [(Drawing controls) " + pipeControl));
  assert.equal(pdf.blocks(defaultLayer, "Pipes").filter(block => block.includes("0.12 0.55 0.5 RG")).length, 16);
  assert.equal(pdf.blocks(hot, "Pipes").filter(block => block.includes("1 0.2 0 RG")).length, 4);
  assert.equal(pdf.blocks(cold, "Pipes").filter(block => block.includes("0.2 0.4 0.8 RG")).length, 4);
  assert.equal(pdf.blocks(cold, "Fittings").length, 4);
  assert.equal(pdf.blocks(projectPipes, "Attachments").length, 4);
  assert.equal(pdf.blocks(hot, "Dimensions and ports").length, 4);
  assert.ok(pdf.blocks(cold, "Dimensions and ports").some(block => block.includes("(F06)")));
  assert.ok(pdf.pages.slice(1).map(pdf.contents).join("").includes("(Tap)"));
  assert.ok(pdf.pages.slice(1).every(page => !pdf.contents(page).includes("BDC")));
});

test("PDF retains the default layer for older layouts and allows an initially hidden default", () => {
  const project = M.exampleProject();
  const legacy = inspect(M.createPdf(project));
  assert.ok(legacy.root.includes("/BaseState /ON /OFF []"));
  assert.equal(legacy.blocks(legacy.groups("Default")[0], "Pipes").length, 24);

  project.layout.layers = [{ ...M.DEFAULT_LAYER, visible: false }];
  const hidden = inspect(M.createPdf(project));
  assert.ok(hidden.root.includes("/BaseState /ON /OFF [" + hidden.groups("Default")[0] + "]"));
  assert.equal(hidden.blocks(hidden.groups("Default")[0], "Pipes").length, 24);
});

test("PDF shows aggregate cut length and packs stock by catalog pipe", () => {
  const project = M.blankProject("Stock count");
  project.schema.pipes.push({ id: "short-stock", parentId: "pipe-32", name: "32 mm short stock", stock: 1800 });
  const cuts = [
    ["pipe-32", 3000], ["pipe-32", 1900], ["pipe-32", 1900], ["pipe-32", 1900], ["pipe-32", 200],
    ["pipe-20", 800], ["pipe-20", 800], ["short-stock", 1000],
  ];
  project.layout.parts = cuts.map(([entityId, value], index) => ({
    id: "pipe-" + index, kind: "pipe", entityId, direction: "1,0,0", roll: 0, mount: null,
    length: { mode: "cut", value },
    freeStart: { position: [0, index * 150, index * 100], direction: [1, 0, 0], rotation: M.IDENTITY_ROTATION },
  }));

  const pdf = inspect(M.createPdf(project));
  const drawing = pdf.contents(pdf.pages[0]);
  const schedule = pdf.pages.slice(1).map(pdf.contents).join("");
  assert.match(drawing, /\(11,500 mm\) Tj ET\n[^\n]*\(Total pipe cut length\)/);
  assert.match(drawing, /\(6\) Tj ET\n[^\n]*\(Stock lengths required\)/);
  assert.doesNotMatch(drawing, /\(P\d+|\(Total stock length\)|\(Pipe labels show exposed length\)/);
  assert.doesNotMatch(schedule, /\(Pipe cut list\)|\(Cut length\)|\(Stock length\)|\(32 mm short stock\)/);
  assert.match(schedule, /\(Fittings and attachments\)/);
  assert.match(schedule, /\(Open ports and clearance warnings\)/);

  project.layout.parts.length = 0;
  const empty = inspect(M.createPdf(project));
  assert.match(empty.contents(empty.pages[0]), /\(0\) Tj ET\n[^\n]*\(Stock lengths required\)/);
});
