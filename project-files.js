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
      const request = indexedDB.open("pipework-studio-project-files", 2);
      let blocked = false;
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("files")) db.createObjectStore("files");
        db.createObjectStore("recoveries", { keyPath: "token" });
      };
      request.onsuccess = () => {
        const db = request.result;
        if (blocked) { db.close(); return; }
        db.onversionchange = () => { db.close(); database = null; };
        resolve(db);
      };
      request.onblocked = () => {
        blocked = true;
        reject(new Error("Close older Pipework Studio tabs to enable project recovery."));
      };
      request.onerror = () => reject(request.error);
    });
  }

  async function transaction(collection, mode, operation) {
    database ||= openDatabase().catch(error => {
      database = null;
      throw error;
    });
    const db = await database;
    return new Promise((resolve, reject) => {
      const options = collection === "recoveries" && mode === "readwrite" ? { durability: "strict" } : undefined;
      const tx = db.transaction(collection, mode, options);
      const request = operation(tx.objectStore(collection));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  }

  function reference(value) {
    const reading = value === undefined;
    const key = "active-project";
    return transaction("files", reading ? "readonly" : "readwrite",
      store => reading ? store.get(key) : value ? store.put(value, key) : store.delete(key));
  }

  function saveRecovery(draft) {
    return transaction("recoveries", "readwrite", store => store.put(draft));
  }

  function recoveries() {
    return transaction("recoveries", "readonly", store => store.getAll());
  }

  async function hasRecovery(token) {
    return !!(await transaction("recoveries", "readonly", store => store.count(token)));
  }

  function clearRecovery(token, contents) {
    return transaction("recoveries", "readwrite", store => {
      const request = store.get(token);
      request.onsuccess = () => {
        if (request.result?.contents === contents) store.delete(token);
      };
      return request;
    });
  }

  async function readText(file) {
    if (file.size > 20 * 1024 * 1024) throw new Error("Choose a file under 20 MB.");
    return file.text();
  }

  async function write(handle, contents, expected) {
    const verify = async () => {
      if (expected !== null && await readText(await handle.getFile()) !== expected) {
        throw new Error("The project file changed on your PC. Open it again or use Save project as.");
      }
    };
    const commit = async () => {
      const writable = await handle.createWritable({ mode: "exclusive" });
      try {
        await verify();
        await writable.write(contents);
        await verify();
        await writable.close();
      } catch (error) {
        await writable.abort().catch(() => {});
        throw error;
      }
    };
    return navigator.locks ? navigator.locks.request("pipework-studio-save-project", commit) : commit();
  }

  Pipework.projectFiles = {
    supported, permission, reference, recoveries, hasRecovery, saveRecovery, clearRecovery, readText, write,
    open: async () => (await window.showOpenFilePicker(picker))[0],
    saveAs: suggestedName => window.showSaveFilePicker({ ...picker, suggestedName }),
  };
})();
