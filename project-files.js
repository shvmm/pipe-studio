(() => {
  "use strict";

  const picker = {
    id: "pipework-project",
    types: [{ description: "Pipework Studio project", accept: { "application/json": [".projects", ".json"] } }],
    excludeAcceptAllOption: true,
  };
  const permission = { mode: "readwrite" };
  const supported = window.isSecureContext && typeof window.showOpenFilePicker === "function" &&
    typeof window.showSaveFilePicker === "function";
  let database;

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("pipework-studio-project-files", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("files");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function reference(value) {
    database ||= openDatabase();
    const db = await database;
    return new Promise((resolve, reject) => {
      const reading = value === undefined;
      const tx = db.transaction("files", reading ? "readonly" : "readwrite");
      const store = tx.objectStore("files");
      const key = "active-project";
      const request = reading ? store.get(key) : value ? store.put(value, key) : store.delete(key);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  }

  async function readText(file) {
    if (file.size > 20 * 1024 * 1024) throw new Error("Choose a file under 20 MB.");
    return file.text();
  }

  async function write(handle, contents, expected) {
    const commit = async () => {
      if (expected !== null && await readText(await handle.getFile()) !== expected) {
        throw new Error("The project file changed on your PC. Open it again or use Save project as.");
      }
      const writable = await handle.createWritable({ mode: "exclusive" });
      try {
        await writable.write(contents);
        await writable.close();
      } catch (error) {
        await writable.abort().catch(() => {});
        throw error;
      }
    };
    return navigator.locks ? navigator.locks.request("pipework-studio-save-project", commit) : commit();
  }

  Pipework.projectFiles = {
    supported, permission, reference, readText, write,
    open: async () => (await window.showOpenFilePicker(picker))[0],
    saveAs: suggestedName => window.showSaveFilePicker({ ...picker, suggestedName }),
  };
})();
