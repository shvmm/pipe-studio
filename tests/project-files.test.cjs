"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const test = require("node:test");

const runtime = { window: {}, navigator: {}, Pipework: {} };
runInNewContext(readFileSync(join(__dirname, "../project-files.js"), "utf8"), runtime);
const Files = runtime.Pipework.projectFiles;

function disk(externalEdit) {
  const state = { contents: "original", aborted: false, writes: 0 };
  const handle = {
    async getFile() { return { size: state.contents.length, text: async () => state.contents }; },
    async createWritable() {
      if (externalEdit === "open") state.contents = "another editor";
      let staged;
      return {
        async write(contents) {
          state.writes++;
          staged = contents;
          if (externalEdit === "stage") state.contents = "another editor";
        },
        async close() { state.contents = staged; },
        async abort() { state.aborted = true; },
      };
    },
  };
  return { state, handle };
}

for (const race of ["open", "stage"]) {
  test(`preserves an external edit during ${race}`, async () => {
    const { state, handle } = disk(race);
    await assert.rejects(Files.write(handle, "our changes", "original"), /changed on your PC/);
    assert.equal(state.contents, "another editor");
    assert.equal(state.aborted, true);
    assert.equal(state.writes, race === "open" ? 0 : 1);
  });
}

test("commits unchanged linked files and explicitly chosen Save As destinations", async () => {
  const linked = disk();
  await Files.write(linked.handle, "saved edits", "original");
  assert.equal(linked.state.contents, "saved edits");
  assert.equal(linked.state.aborted, false);

  const destination = disk("open");
  await Files.write(destination.handle, "new project copy", null);
  assert.equal(destination.state.contents, "new project copy");
});
