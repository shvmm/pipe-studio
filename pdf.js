(() => {
  "use strict";

  const M = Pipework;
  const { dot, lerp, length, sub } = M.math;
  const WIDTH = 842;
  const HEIGHT = 595;
  const INK = [0.09, 0.15, 0.21];
  const MUTED = [0.30, 0.38, 0.45];
  const RULE = [0.83, 0.88, 0.90];
  const PALE = [0.95, 0.97, 0.98];
  const TEAL = [0.12, 0.55, 0.50];
  const BLUE = [0.24, 0.37, 0.53];
  const BRASS = [0.64, 0.38, 0.15];
  const DRAWING_CONTROLS = { pipe: "Pipes", fitting: "Fittings", attachment: "Attachments", dimensions: "Dimensions and ports" };
  const COMPONENT_COLOURS = { pipe: TEAL, fitting: BLUE, attachment: BRASS };
  const WINDOWS1252 = new Map([...("€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ")].map((letter, index) => [letter, 128 + index]));
  const ascii = new TextEncoder();
  const n = value => Number(value.toFixed(3));
  const color = rgb => rgb.join(" ");

  function pdfText(value) {
    return "(" + [...String(value)].map(letter => {
      const code = WINDOWS1252.get(letter) ?? letter.codePointAt(0);
      if (code < 32) return " ";
      if (code > 255) return "?";
      if (code > 126) return "\\" + code.toString(8).padStart(3, "0");
      return "\\()".includes(letter) ? "\\" + letter : letter;
    }).join("") + ")";
  }

  function unicodeText(value) {
    return "<FEFF" + value.split("").map(letter => letter.charCodeAt(0).toString(16).padStart(4, "0")).join("") + ">";
  }

  function drawingLayers(writer, scene) {
    const group = name => writer.add("<< /Type /OCG /Name " + unicodeText(name) + " >>") + " 0 R";
    const layers = new Map([...scene.layers.values()].map((layer, index) =>
      [layer.id, { index, ref: group(layer.name), visible: layer.visible }]));
    const controls = new Map(Object.entries(DRAWING_CONTROLS).map(([kind, name]) => [kind, group(name)]));
    const layerRefs = [...layers.values()].map(layer => layer.ref).join(" ");
    const controlRefs = [...controls.values()].join(" ");
    const hidden = [...layers.values()].filter(layer => !layer.visible).map(layer => layer.ref).join(" ");
    const configuration = "/OCProperties << /OCGs [" + layerRefs + " " + controlRefs +
      "] /D << /Name (Layout layers) /BaseState /ON /OFF [" + hidden + "] /Order [[(Project layers) " +
      layerRefs + "] [(Drawing controls) " + controlRefs + "]] >> >>";
    const properties = new Map();
    function property(kind, layerId) {
      const layer = layers.get(layerId);
      const name = kind + layer.index;
      if (!properties.has(name)) {
        // The named layer and the matching drawing control must both be visible.
        const membership = writer.add("<< /Type /OCMD /OCGs [" + layer.ref + " " + controls.get(kind) + "] /P /AllOn >>");
        properties.set(name, membership);
      }
      return name;
    }
    return { configuration, properties, property };
  }

  class PdfWriter {
    constructor() { this.objects = [null]; }
    add(contents = "") {
      this.objects.push(contents);
      return this.objects.length - 1;
    }
    set(id, contents) { this.objects[id] = contents; }
    stream(contents, parameters = "") {
      return this.add("<< /Length " + contents.length + " " + parameters + " >>\nstream\n" + contents + "\nendstream");
    }
    write(root, info) {
      let file = "%PDF-1.7\n%Pipework Studio\n";
      const offsets = ["0000000000 65535 f "];
      this.objects.slice(1).forEach((object, index) => {
        offsets.push(String(file.length).padStart(10, "0") + " 00000 n ");
        file += (index + 1) + " 0 obj\n" + object + "\nendobj\n";
      });
      const start = file.length;
      file += "xref\n0 " + offsets.length + "\n" + offsets.join("\n") + "\ntrailer\n<< /Size " + offsets.length +
        " /Root " + root + " 0 R /Info " + info + " 0 R >>\nstartxref\n" + start + "\n%%EOF\n";
      return ascii.encode(file);
    }
  }

  class Sheet {
    constructor(writer) {
      this.writer = writer;
      this.commands = ["1 J 1 j"];
      this.images = [];
    }
    text(x, y, value, size = 11, rgb = INK, bold = false) {
      const text = String(value).replace(/[\r\n\t]/g, " ");
      if ([...text].some(letter => letter.codePointAt(0) > 255 && !WINDOWS1252.has(letter)) && globalThis.document) {
        this.textMask(x, y, text, size, rgb, bold);
        return;
      }
      this.commands.push("BT /" + (bold ? "B" : "R") + " " + size + " Tf " + color(rgb) + " rg " + n(x) + " " +
        n(HEIGHT - y) + " Td " + pdfText(text) + " Tj ET");
    }
    textMask(x, y, text, size, rgb, bold) {
      const canvas = document.createElement("canvas");
      let context = canvas.getContext("2d");
      const font = (bold ? "bold " : "") + size * 3 + 'px "Segoe UI", sans-serif';
      context.font = font;
      const metric = context.measureText(text);
      const top = Math.ceil(metric.actualBoundingBoxAscent || size * 3) + 2;
      const bottom = Math.ceil(metric.actualBoundingBoxDescent || size) + 2;
      canvas.width = Math.ceil(metric.width + 5);
      canvas.height = top + bottom;
      context = canvas.getContext("2d");
      context.font = font;
      context.textBaseline = "alphabetic";
      context.fillText(text, 2, top);
      const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let raster = "";
      for (let row = 0; row < canvas.height; row++) {
        for (let col = 0; col < canvas.width; col += 8) {
          let byte = 0;
          for (let bit = 0; bit < 8 && col + bit < canvas.width; bit++) {
            if (data[(row * canvas.width + col + bit) * 4 + 3] > 112) byte |= 128 >> bit;
          }
          raster += byte.toString(16).padStart(2, "0");
        }
        raster += "\n";
      }
      const reference = this.writer.stream(raster + ">", "/Type /XObject /Subtype /Image /ImageMask true /Width " + canvas.width +
        " /Height " + canvas.height + " /BitsPerComponent 1 /Decode [1 0] /Filter /ASCIIHexDecode");
      const name = "Im" + (this.images.length + 1);
      this.images.push("/" + name + " " + reference + " 0 R");
      this.commands.push("q " + color(rgb) + " rg " + n(canvas.width / 3) + " 0 0 " + n(canvas.height / 3) + " " +
        n(x - 2 / 3) + " " + n(HEIGHT - y - bottom / 3) + " cm /" + name + " Do Q");
    }
    polyline(points, rgb, width) {
      if (!points.length) return;
      this.commands.push(color(rgb) + " RG " + n(width) + " w " +
        points.map(([x, y], index) => n(x) + " " + n(HEIGHT - y) + (index ? " l" : " m")).join(" ") + " S");
    }
    rect(x, y, width, height, fill, stroke) {
      const colors = (fill ? color(fill) + " rg " : "") + (stroke ? color(stroke) + " RG 0.7 w " : "");
      this.commands.push(colors + n(x) + " " + n(HEIGHT - y - height) + " " + n(width) + " " + n(height) + " re " +
        (fill && stroke ? "B" : fill ? "f" : "S"));
    }
    dot(x, y, radius, rgb) {
      this.polyline([[x, y], [x + 0.001, y]], rgb, radius * 2);
    }
    layer(name, draw) {
      this.commands.push("/OC /" + name + " BDC");
      draw();
      this.commands.push("EMC");
    }
    clip(x, y, width, height, draw) {
      this.commands.push("q " + n(x) + " " + n(HEIGHT - y - height) + " " + n(width) + " " + n(height) + " re W n");
      draw();
      this.commands.push("Q");
    }
  }

  function short(text, max) {
    const letters = [...String(text)];
    return letters.length > max ? letters.slice(0, max - 1).join("") + "…" : letters.join("");
  }

  function header(sheet, project, title) {
    sheet.text(40, 34, "PIPEWORK STUDIO", 10, TEAL, true);
    sheet.text(40, 59, short(project.name, 65), 21, INK, true);
    sheet.text(631, 43, title, 13, INK, true);
    sheet.text(631, 58, "Dimensions in whole millimeters", 9, MUTED);
    sheet.polyline([[40, 70], [802, 70]], RULE, 0.8);
  }

  function footer(sheet, page, count) {
    sheet.polyline([[40, 560], [802, 560]], RULE, 0.8);
    sheet.text(40, 575, "Pipework Studio", 9, MUTED, true);
    sheet.text(622, 575, "Layout and component schedule", 9, MUTED);
    sheet.text(775, 575, page + " / " + count, 9, MUTED, true);
  }

  function projectInFrame(tubes, angles, x, y, width, height) {
    const basis = M.cameraAxes(...angles);
    const raw = point => [dot(point, basis.right), -dot(point, basis.up)];
    const min = [Infinity, Infinity];
    const max = [-Infinity, -Infinity];
    for (const tube of tubes) {
      for (const point of tube.points || [tube.point]) {
        const projected = raw(point);
        const radius = Math.max(tube.radius, tube.endRadius || 0);
        for (let i = 0; i < 2; i++) {
          min[i] = Math.min(min[i], projected[i] - radius);
          max[i] = Math.max(max[i], projected[i] + radius);
        }
      }
    }
    const scale = tubes.length ? Math.min(width / Math.max(1, max[0] - min[0]), height / Math.max(1, max[1] - min[1]), 3) : 1;
    const pivot = tubes.length ? lerp(min, max, 0.5) : [0, 0];
    return {
      scale,
      point(point) {
        const [u, v] = raw(point);
        return [x + width / 2 + (u - pivot[0]) * scale, y + height / 2 + (v - pivot[1]) * scale];
      },
    };
  }

  function figure(sheet, figures, scene, layers, rectangle, view, label, annotated) {
    const [x, y, width, height] = rectangle;
    sheet.rect(x, y, width, height, [1, 1, 1], RULE);
    sheet.rect(x + 1, y + 1, width - 2, 24, PALE);
    sheet.text(x + 11, y + 16, label, 10, INK, true);
    const tubes = Object.values(figures).flatMap(entries => entries.flatMap(entry => entry.tubes));
    if (!tubes.length) {
      sheet.text(x + 14, y + 48, "No components placed.", 10, MUTED);
      return;
    }
    const camera = projectInFrame(tubes, M.cameraViews[view], x + 24, y + 38, width - 48, height - 56);
    sheet.clip(x + 2, y + 25, width - 4, height - 27, () => {
      for (const entries of Object.values(figures)) {
        for (const { item, tubes, hue, customColour } of entries) {
          sheet.layer(layers.property(item.part.kind, item.layerId), () => {
            for (const tube of tubes) {
              const strokeWidth = Math.min(16, Math.max(1.15, tube.radius * 2 * camera.scale));
              if (tube.point) sheet.dot(...camera.point(tube.point), strokeWidth / 2, hue);
              else {
                const points = tube.points.map(camera.point);
                if (customColour) sheet.polyline(points, MUTED, strokeWidth + 0.9);
                sheet.polyline(points, hue, strokeWidth);
              }
            }
          });
        }
      }
      for (const port of scene.open) {
        sheet.layer(layers.property("dimensions", port.item.layerId), () => {
          const [u, v] = camera.point(port.point);
          sheet.dot(u, v, annotated ? 3.5 : 2.25, TEAL);
          sheet.dot(u, v, annotated ? 1.7 : 1, [1, 1, 1]);
        });
      }
      if (!annotated) return;
      const labels = [];
      const parts = [...figures.fitting];
      // Give labels on initially visible layers priority when views are crowded.
      const visible = item => scene.layers.get(item.layerId).visible;
      parts.sort((a, b) => Number(visible(b.item)) - Number(visible(a.item)));
      for (const { item } of parts) {
        const [u, v] = camera.point(item.center);
        const text = item.label;
        const w = text.length * 5.0 + 9;
        const left = Math.min(x + width - w - 7, Math.max(x + 7, u - w / 2));
        const preferred = [v - 22, v + 25, v - 41, v + 44];
        const baseline = preferred.find(candidate => candidate > y + 38 && candidate < y + height - 8 &&
          !labels.some(other => Math.abs(other.baseline - candidate) < 13 && other.left < left + w && other.left + other.w > left));
        if (baseline === undefined) continue;
        labels.push({ baseline, left, w });
        sheet.layer(layers.property("dimensions", item.layerId), () => {
          const sign = Math.sign(baseline - v);
          sheet.polyline([[u, v + sign * 3], [u, baseline + (sign < 0 ? 3 : -9)]], RULE, 0.75);
          sheet.rect(left, baseline - 9, w, 13, [1, 1, 1], RULE);
          sheet.text(left + 4, baseline, text, 8, INK, true);
        });
      }
    });
  }

  function stockLengthsRequired(pipes) {
    const cutsByStock = new Map();
    for (const { entity, cut } of pipes) {
      if (!cutsByStock.has(entity)) cutsByStock.set(entity, []);
      cutsByStock.get(entity).push(cut);
    }

    let count = 0;
    for (const [entity, cuts] of cutsByStock) {
      const offcuts = [];
      // Start with the longest pieces, then reuse the smallest offcut that fits.
      cuts.sort((a, b) => b - a);
      for (const cut of cuts) {
        let bestFit = -1;
        for (const [index, remaining] of offcuts.entries()) {
          if (remaining >= cut && (bestFit === -1 || remaining < offcuts[bestFit])) bestFit = index;
        }
        if (bestFit === -1) offcuts.push(entity.stock - cut);
        else offcuts[bestFit] -= cut;
      }
      count += offcuts.length;
    }
    return count;
  }

  function drawingPage(sheet, project, scene, report, layers) {
    header(sheet, project, "Layout drawing");
    const figures = { pipe: [], fitting: [], attachment: [] };
    for (const item of scene.items.values()) {
      const { kind, colour } = item.part;
      const customColour = kind === "pipe" && colour;
      const hue = customColour ? [...colour.slice(1)].map(digit => parseInt(digit, 16) / 15) : COMPONENT_COLOURS[kind];
      figures[kind].push({ item, tubes: M.tubesForItem(item), hue, customColour });
    }
    figure(sheet, figures, scene, layers, [40, 84, 490, 367], "iso", "Isometric", true);
    for (const [index, [view, label]] of [["top", "Top"], ["front", "Front"], ["side", "Side"]].entries()) {
      figure(sheet, figures, scene, layers, [543, 84 + index * 123, 259, 121], view, label, false);
    }
    const metrics = [
      [M.mm(report.cut), "Total pipe cut length"], [M.number(stockLengthsRequired(report.pipes)), "Stock lengths required"],
      [report.fittingCount, "Fittings"], [report.attachmentCount, "Attachments"],
    ];
    metrics.forEach(([value, label], i) => {
      const x = 40 + i * 194;
      sheet.rect(x, 464, 180, 49, PALE, RULE);
      sheet.text(x + 11, 486, value, 16, INK, true);
      sheet.text(x + 11, 501, label, 9, MUTED);
    });
    const legend = [[TEAL, "Default pipe"], [BLUE, "Fittings"], [BRASS, "Attachments"]];
    legend.forEach(([hue, label], index) => {
      const x = 45 + index * 102;
      sheet.polyline([[x, 534], [x + 14, 534]], hue, 4);
      sheet.text(x + 21, 537, label, 9, MUTED);
    });
    sheet.text(513, 537, "Open ports " + scene.open.length, 9, MUTED);
  }

  function schedulePages(writer, project, scene, report) {
    const sheets = [];
    let sheet, y;
    const newSheet = () => {
      sheet = new Sheet(writer);
      sheets.push(sheet);
      header(sheet, project, "Component schedule");
      y = 91;
    };
    newSheet();
    const section = (label, headings, columns, rows) => {
      const caption = continued => {
        sheet.text(40, y + 13, label + (continued ? " (continued)" : ""), 13, INK, true);
        y += 22;
        if (!headings.length) return;
        sheet.rect(40, y, 762, 22, PALE);
        headings.forEach((heading, i) => sheet.text(columns[i], y + 14, heading, 9, MUTED, true));
        y += 22;
      };
      if (y + 75 > 550) newSheet();
      caption(false);
      if (!rows.length) {
        sheet.text(47, y + 15, "None", 10, MUTED);
        y += 26;
      }
      for (const row of rows) {
        if (y + 19 > 549) {
          newSheet();
          caption(true);
        }
        row.forEach((entry, i) => sheet.text(columns[i], y + 13, entry, 9.5, INK, i === 0));
        y += 19;
        sheet.polyline([[40, y], [802, y]], RULE, 0.5);
      }
      y += 10;
    };
    section("Fittings and attachments", ["Catalog entity", "Type", "Count"], [48, 500, 739],
      [...report.fittings.map(({ entity, count }) => [short(entity.name, 72), "Fitting", count]),
        ...report.attachments.map(({ entity, count }) => [short(entity.name, 72), "Attachment", count])]);
    section("Open ports and clearance warnings", [], [48], [
      ...scene.open.map(port => [short(port.item.label + " · " + port.name + " · " + M.connectionLabel(port.connection) +
        " · Ø" + M.mm(port.diameter), 105)]),
      ...M.pipeClearances(scene).map(warning => [warning]),
    ]);
    return sheets;
  }

  function createPdf(project, scene = M.resolve(project)) {
    const writer = new PdfWriter();
    const root = writer.add();
    const pages = writer.add();
    const regular = writer.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    const bold = writer.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    const layers = drawingLayers(writer, scene);
    const summary = M.report(scene);
    const drawing = new Sheet(writer);
    drawingPage(drawing, project, scene, summary, layers);
    const props = [...layers.properties].map(([name, reference]) => "/" + name + " " + reference + " 0 R").join(" ");
    const sheets = [drawing, ...schedulePages(writer, project, scene, summary)];
    const children = sheets.map((sheet, index) => {
      footer(sheet, index + 1, sheets.length);
      const stream = writer.stream(sheet.commands.join("\n"));
      return writer.add("<< /Type /Page /Parent " + pages + " 0 R /MediaBox [0 0 " + WIDTH + " " + HEIGHT + "] /Resources << /Font << /R " +
        regular + " 0 R /B " + bold + " 0 R >>" + (index === 0 ? " /Properties << " + props + " >>" : "") + " /XObject << " + sheet.images.join(" ") +
        " >> >> /Contents " + stream + " 0 R >>");
    });
    writer.set(pages, "<< /Type /Pages /Count " + children.length + " /Kids [" + children.map(id => id + " 0 R").join(" ") + "] >>");
    writer.set(root, "<< /Type /Catalog /Pages " + pages + " 0 R " + layers.configuration + " >>");
    const info = writer.add("<< /Title " + unicodeText(project.name) + " /Creator (Pipework Studio) >>");
    return writer.write(root, info);
  }

  M.createPdf = createPdf;
})();
