# Pipework Studio

[Open the planner](https://shvmm.github.io/pipe-studio/) · [Shvmm’s website](https://shvmm.github.io/)

Pipework Studio is a browser-based 3D editor for planning connected pipe runs.
Open `index.html` from this folder in a browser, or run `node preview.cjs` and open
`http://127.0.0.1:4173`. The app runs locally with no dependencies.

## Lay out a run

1. Explore the utility room example or choose **New layout** in the project menu.
2. Choose a pipe or fitting and connect it to the origin or a green open port.
3. Choose a direction at the origin. Connected components follow the port
   direction, including compound angles. Use **Q** and **E** to cycle
   distinct fitting orientations in 45° steps.
4. Enter either the exposed or cut length in whole millimeters, then choose **Place**. Place
   couplers manually to continue a straight run beyond one stock length.
5. Select placed parts to edit their lengths. The most recently edited length
   drives socket-depth recalculation. Connected downstream parts move with
   their ports.
   The pipe inspector shows its exposed length and the distance between the
   connected fitting centres. Each centre requires a unique intersection of
   the fitting's port axes.
   Click a pipe or fitting port in the viewport or under **Connections** to
   see its world X, Y, and Z in millimeters in the bottom status bar.

Drag to orbit, right-drag or Shift-drag to pan, and scroll or pinch to zoom.
Use the camera presets for isometric, top, front, and side views.
Use **Ortho / Persp** beside **Iso** to switch the projection at the current angle.
When the grid is enabled, its minor spacing changes by powers of ten as you
zoom, starting at 1 mm. Major lines appear every ten minor intervals. The
status bar shows the current minor spacing. Every grid plane passes through
the world origin (0, 0, 0).
The status bar also shows the viewport's redraw rate, draw time, and face
count. It reads **Idle** when the viewport stops redrawing.
The origin axes extend one major interval. X is red, Y is green, and Z is blue.
Use the sun or moon button in the header to switch themes. The browser
remembers your choice.

Fitting placement shows each distinct inlet and roll choice once. The
comparison uses the rendered geometry and the port definitions. For an
installed fitting, moving an existing connection counts as a distinct
orientation.

## Layers and pipe colours

Click empty space in the viewport to show layers and placed components in
the inspector. Use the inline layer controls to add, rename, show, hide, or
delete layers. The **Layers** button opens the same controls while editing
a part. Pick a placement layer or assign one directly in a part's
inspector. Attachments can use their own layer or follow their host part.
Deleting a layer moves its contents to the default layer. Visibility
controls the 3D editor, and the cut list counts the whole layout.

Select a placed pipe and choose **Colour** to open the 216-swatch hexagon.
You can also enter three-digit hex using 0, 3, 6, 9, C or F per channel.
Select the centre swatch for the default colour. Project backups retain
layers, visibility, and pipe colours.
**Next pipe colour** in the inspector lists the colours already used in the
layout. Pick one to reuse it on newly placed pipes, including **Fit pipe**,
or choose **Default**.
Hold **Ctrl** or **Cmd** and click components to toggle them in the
selection. Choose a **Layer** in the inspector to move the selection together.
**Change colour** applies to pipes in the selection. Undo restores a batch
change in one step.

## Fit a pipe between fittings

Hold **Ctrl** or **Cmd** and select two fittings, then choose **Fit pipe**.
Open sockets must match in diameter and face each other on one axis. Choose
the socket pair, pipe stock, and layer. Exposed and cut lengths use whole
millimeters, and the cut includes insertion at both ends. The fitted pipe
connects both sockets without moving the fittings. Its length follows their
positions as long as the pair stays aligned and within stock.

## Move and rotate placed parts

Select a pipe or fitting and choose **Transform** in the inspector. Enter
whole-millimeter X, Y, and Z offsets and rotate in 45° steps around the marked
pipe start or fitting inlet. Review the preview, then choose **Apply transform**.
The connected run moves by default, including runs joined by fitted pipes.
Those pipes keep their exposed and cut lengths. **Selected branch** releases its
upstream connection and moves the selected component and everything downstream.
If a fitted pipe joins the branch to the rest of the run, move the connected
run or remove that pipe first. A transform releases any anchor ports used by
the parts it moves. Transforms support undo and are saved in project files.

## Remove parts

Select a pipe or fitting and choose **Remove**. **This part only** keeps
remaining parts in place. Branches released from their parent become
independent runs. To remove a branch too, choose the connected port that
leads into it. The dialog shows the affected part and attachment counts
before you confirm. Undo restores the whole removal in one step.

## Start an independent run

Choose **Anchor** in the 3D toolbar. Set its position by clicking the view or
entering X, Y, and Z in millimeters. The default anchor has two start ports.
For each port, use the signed axis buttons to choose **Run direction** and
**Offset toward**. Each selector supports one axis or two for a 45° diagonal.
Selecting a third replaces the oldest choice. Enter the separation from the
anchor in millimeters. For a parallel pair, give both ports the same run
direction and offset the second perpendicular to it.

Place the anchor, then select a purple start port and choose a pipe or
fitting from the palette. Use the layout list to find and edit saved anchors.
Project files include the anchors and their port settings.

## Keyboard shortcuts

Open **Keyboard shortcuts** below the parts palette. Select a key to change
it. The browser saves your assignments. While positioning an anchor or
transforming a part, A, Q, and W increase X, Y, and Z. D, E, and S decrease
them. Tap Shift on its own to switch between 1 mm and 10 mm steps. The
inspector shows the active step. Keep focus outside the input fields to use
the movement keys. While placing a fitting or with one selected, press **R**
to cycle to the next distinct roll or **Shift+R** to cycle back. **Q** and
**E** are also available.

## Catalog and files

- Use **Catalog** to add, duplicate, edit, or delete definitions. Duplicate a
  pipe for a different stock length at the same diameter. **Duplicate** a
  fundamental fitting to size matching ports together. Use **Size ports
  separately** or **Create size variant** for independent sizes. In a duplicate
  or variant, **Reference** follows the parent and **Custom** saves a value for
  that entry. Hold the source button beside a field to switch modes, or focus
  the button and press Enter or Space. Every entry has its own unique name
  across the catalog. Names
  from older backups are saved as explicit names, with a number added to
  resolve any collisions. A referenced port list
  follows the parent's ports. Switch the port list to **Custom** to add or remove
  ports. Copies from earlier files retain their saved values as custom fields.
- **Threaded fittings** lists fittings and attachments with a male or female
  thread. The parts picker uses the same sections as the catalog.
- Catalog connections are **Socket**, **Male thread**, and **Female thread**.
  A socket accepts a matching bare pipe end. Male and female threads mate at
  the same diameter. Use a pipe segment wherever the layout needs a plain end.
- **Hot/cold mixer with shower** has two male inlets 150 mm apart, a male
  shower outlet 150 mm above their midpoint, and an integral tap. All three
  threaded ports face the wall on the same plane and fit matching female
  threaded elbows.
  **4-way diverter** has female hot and cold inlets, male shower and spout
  outlets, and a modeled push button at the outlet junction. The inlets and
  straight spout form a tee below the raised shower branch. Both use Ø20 mm
  ports by default. Older catalogs with a Ø20 mm pipe size receive both entries
  on import.
- The defaults are 20, 25, 32, 40, 50, and 63 mm diameters with 3 m stock.
  Starter fitting geometry and insertion depths are adjustable visual
  defaults. Port offsets are entered in whole millimeters. Proportional
  offsets and percentage-based socket depths round to the nearest millimeter
  at the referenced pipe diameter. Fitting bodies use whole-millimeter
  diameters and construction lengths.
- A `.schema` file contains the pipe, fitting, and attachment catalog.
  A `.projects` file includes the catalog, layout, and current keyboard
  shortcut assignments. Both are JSON. Opening a project restores the
  shortcuts saved in that file. Backups made before shortcut export keep
  your current assignments.
  Version 1 backups are rounded to whole millimeters on import.
- The editor validates imports and catalog edits against live connections,
  stock limits, and referenced definitions.

## Work from a project file on your PC

In desktop Chrome or Edge, choose **Open project file** when prompted and
allow read and write access. Choose **Save current as** to create a project
file from the current layout. Edits and shortcut changes then save back to
the linked file, and the status bar shows its name and save status. The
browser may ask for permission again when reopening the file.

If the file has changed on disk, autosave pauses with the disk version intact.
Open **Recover unsaved edits** in the project menu to retrieve a pending copy,
even after switching to another project or reloading. Save the recovered
layout to your PC from the editor.

Use **Save project as** to switch to a new file, or **Export project** to
download a separate copy. Choose **Continue in browser** to use the browser
draft. **Import project** and **Export project** also work in browsers
without direct file access.

## Place an attachment

Choose a tap, shower head, or other attachment from the parts picker. The
default shower head has a male Ø20 mm thread and fits a matching female port.
Select a compatible open port in the viewport or the **Connect at** list,
choose its layer, and place it. Select a placed attachment in the viewport, the layout list, or
its host's **Connections** to inspect it, move it to a layer, or remove it.

## Export a PDF

Choose **Export layered PDF** from the project menu. The drawing includes
isometric, top, front, and side views and uses the pipe colours assigned in
the layout. In a PDF reader's Layers panel, **Project layers** lists the
named layers with the same initial visibility as the layout. Switching a
layer also switches its port markers and fitting labels. **Drawing
controls** toggles pipes, fittings, attachments, and dimensions across all
project layers.

The pipe summary gives the total cut length and the number of stock
lengths required. The stock estimate groups cuts by catalog pipe, starts
with the longest cuts, and reuses offcuts that fit. The component schedule
covers the whole project, including fittings, attachments, and open ports.
