# Hush3D: what is being built (night of 2026-12-31)
User's task: "converting few maps, weapons and rules, make it feel the same but in true 3d" (Babylon.js). Online since 2026-12-31; ~/Projects/Hush stays untouched.
- js/level.js: + `solids` (slabs: convex prisms with flat or sloping top: bridges, platforms, ramps, crates, pipes). cast, move, ground, roof know them.
- js/nav.js: walking net with layers (on top of slabs). Sound stays on the flat net.
- js/geo.js: all faces of a map (walls, floors, slabs) with places in the light map; shared by tools/bake.js and js/view.js.
- tools/bake.js: lamps + shadows -> data/<map>.light; `level.lightAt` in the rules reads the same light.
- js/view.js: Babylon scene, same interface as before (draw, snap, spot, mesh, land, flash, tint, sight, night, gamma, sharp).
- data/tex/*.webp: Freedoom pictures sharpened 4x (tools/sharpen.py). js/extra3d.js: slabs per map.
