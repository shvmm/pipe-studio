"use strict";

const { createServer } = require("node:http");
const { readFile } = require("node:fs/promises");
const { extname, resolve, sep } = require("node:path");

const root = resolve(__dirname);
const port = Number(process.argv[2] || 4173);
const types = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript" };
const pages = new Set(["/index.html", "/styles.css", "/model.js", "/viewport.js", "/pdf.js", "/shortcuts.js", "/project-files.js", "/app.js"]);
const server = createServer(async (request, response) => {
  try {
    const requested = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    const pathname = requested === "/" ? "/index.html" : requested;
    const path = resolve(root, "." + pathname);
    const type = types[extname(path)];
    if (!pages.has(pathname) || !path.startsWith(root + sep) || !type) {
      response.writeHead(404).end("Not found");
      return;
    }
    const content = await readFile(path);
    response.writeHead(200, { "Content-Type": type + "; charset=utf-8", "Cache-Control": "no-store" }).end(content);
  } catch {
    response.writeHead(404).end("Not found");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log("Local: http://127.0.0.1:" + server.address().port);
});
