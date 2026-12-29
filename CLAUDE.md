# Hush (working title): stealthy deathmatch in Doom-like levels
Plain JavaScript modules, own small WebGL 2 renderer, no libraries. PC (mouse and keyboard) comes first, the user said on 2026-12-29; phone controls exist, leave them as they are. The user is not a programmer: plain words, small steps, ask before every upload.
- No Node here: rules are tested with `gjs -m tests/….js` (level, rules, hide, hunt [number]); all finish within seconds.
- The original Doom's levels, pictures and sounds may never be published; Freedoom's may, with data/FREEDOOM-*.txt beside them. `freedoom/` = the downloads (not in git).
- Sizes are Doom's own: player 56 high, step 24. x east, y north, z up; yaw counts to the left; pitch > 0 looks down.
- js/rules.js: THE numbers (weapons, wounds, noise, stamina, being seen). js/sim.js: the game, no pictures, one command per fighter, events through `on` (meant to run on the host later). js/bot.js: the hunter, knows only what it sees and hears. js/level.js: walls, doors, lifts, sight. js/nav.js: path net and the way of sound. js/wad.js: Doom's file format. js/view.js: drawing. js/sound.js, js/input.js, js/main.js (page, loop, screen).
- Aiming: `f.aim` 0..1 in sim.js, `AIM`, `stray`, `switchTime` in rules.js; the cross on the screen shows `stray`. Browser tests: ~/Projects/backups/hush-tests (h.py starts the game).
- Special weapons: `SPECIALS`, `arm`, `take('special')` in rules.js; what flies and blasts: `flying`, `boom` in sim.js; which gun a hunter takes: `gun` in bot.js; pictures in the hand: `hand` in main.js.
- Another level: `tools/pack.py <wad> MAPxx data/x.wad`. Doors that need a hidden switch stand open from the start (level.js).
- Agreed with the user, not built yet: online play for 2-6, one life per round; BFG for whoever is furthest behind; more levels; reading the user's own DOOM.WAD from their device.
- Models, all made in code: js/shape.js (tools: box, plate, turn, loft; x forward, y left, z up), js/models.js (the robot, your arms, the weapons, `HELD` = where hands and sights go), js/pose.js (walking, crouching, holding, reloading, falling: pure numbers), main.js `robot(f)` and `hand(dt, cam)` put them in the picture, view.js `models()` draws them. One step = `STRIDE` in pose.js, which also times the step sounds in sim.js.
- The robot must fit the hit zones (56 high, 34 crouched). After changes: `gjs -m tests/pose.js`. Look at models: tests/turn.html, then `show([['robot', angle, size, 0, 28]], 1)` in the browser's console.
- Words on screen: wreck, repair kit, hull, damaged (robots, not people). In the code still medkits, blood, body.
- Never use Ctrl as a game key: Ctrl+W (walking!) closes the browser tab and a page cannot stop it. Crouch is C.
