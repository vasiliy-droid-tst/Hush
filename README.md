# Hush (working title)

A slow, careful hunt in Doom's kind of places: light and noise matter more than speed. Runs in the browser, on PC and phone.
Play it: `./play.sh`, then http://localhost:8600

**First version:** one level (Freedoom 2, MAP02), one hunter at a time, played by the computer. No online play yet.

- **Moving:** walking is heard some way off, running about four times as far, crouching not at all. Running uses stamina; empty it and you pant aloud and your hands shake. No shooting while sprinting: the trigger does nothing. Afterwards the weapon has to come up first (0.2 to 0.5 s; heavy weapons and hurt arms take longer).
- **Aiming (hold the right mouse button; the Aim button on a phone):** the gun comes up, the view closes in and shots stray far less, but you walk at about a third of the pace and there is no aiming while sprinting: the button does nothing until the run is over. The cross in the middle shows how far a shot may stray.
- **The scattergun** kills with one blast close up; its pellets spread and lose force quickly, so across a room it only stings. The coil pistol hits just as hard far away.
- **Place my weapons** (menu): put each weapon where you like to see it, separately for walking, aiming, running and reloading (the reload stands still; a slider steps through it). Drag = move, right button = turn, wheel = closer or further, Shift + right button = lean over; or use the sliders. On a phone: one finger moves or turns, two fingers bring it closer. Only the picture changes, not where shots go. It is remembered on that device.
- **Attachments** (menu, on or off before the game; online the host decides): one on your guns (silencer, larger magazine, laser pointer) and one on yourself (night vision, soft soles, extra plating). Each costs something too; the menu says what. Hunters carry them as well, and you can exchange yours at a wreck (2.5 seconds). N = night vision.
- **The computer's hunters** (menu): five ways of hunting (Ghost, Spider, Brawler, Marksman, Fox), and who thinks for them: the game, or **Qwen**, the AI on this PC. Qwen plays one robot itself: it looks at a picture from that robot's eyes, hears what the robot hears, and decides where to go, whether to shoot, wait, peek or flee, which gun, and what it takes along. The game is only its hands and legs. It can miss you. After a hunt you read what it was thinking, and it writes down what it has learned about you; the list is in the menu, stays on this PC, and can be erased there. Needs `python3 tools/play-server.py --bind 0.0.0.0 --key-file FILE` instead of `./play.sh`; without it the game thinks for the hunters.
- **Reloading:** R. Every gun reloads and takes its time, 1.5 to 3.4 seconds (hurt arms: longer), and others hear it. Bottom right: shots in the gun / spare shots, with the spare magazines as small bars. Red = nearly empty. Heavy weapons have their own few spare shots: rotary gun 40 + 30, rocket launcher 1 + 2, arc rifle 20 + 20, power cutter two cells.
- **Free aim:** while aiming, the gun and the cross move first, inside a small box round the middle of the screen; only past its edge does the view turn. Shots go where the cross is. Let go and the gun drifts back to the middle. Can be switched off in the menu.
- **Recoil:** every shot throws the view up, heavy weapons most. About half comes back by itself; pull the mouse down to hold it. Less when aimed or crouched, more with a hurt arm or out of breath.
- **Changing weapons** takes 0.5 s (fist), 0.8 s (coil pistol) or 1.1 s (scattergun), longer with a hurt arm. No shooting meanwhile.
- **Seeing sounds:** marks on a ring round the middle of the screen point to what you hear: walking (white), running (orange), shots (red), doors and lifts (blue), the rest (gold). Stronger means nearer. Behind a corner they point to the opening the sound comes through.
- **Crouching:** takes about a third of a second; once down, a third less damage (not to the head), harder to see, doors open quietly.
- **Peeking (Q/E, at a corner):** only your sight goes round the corner. You cannot be hit there, but you cannot walk or shoot either, and you see less to the sides.
- **Wounds:** legs slow you and make you limp and bleed; arms make reloading, switching and searching slower; a blow to the head blurs sight and hearing for a while.
- **Supplies:** everybody starts with the same: coil pistol (20 bullets), scattergun (8 shells), a repair kit, a noise maker, light armour. More only from the fallen: hold F by a wreck, then choose. (With a door beside it: a short tap on F opens the door.)
- **Special weapon:** chosen before each life, one of seven, with little ammunition: power cutter, twin scattergun, rotary gun, rocket launcher, arc rifle, repeater (small and very fast, for close quarters), battle rifle (heavy, hits hard at any distance, climbs). The last two share their bullets with the pistol. Hunters carry one too; from a wreck you can take it in exchange for yours.
- **Medkit:** health, or arms and legs. Not both.
- **With friends:** one makes a game and passes on the 4-letter code, up to 5 others join. One life per round; the last one standing wins it. Computer hunters (0 to 4, the host chooses) fight everybody. Once down you watch the others. The host's PC runs the game: if it leaves, the game ends. The free PeerJS server only introduces the players, as in Catacombs.
- **Your weapon on the screen (menu):** on the right, left, in the middle or not at all; small; with or without your hands. Aiming with the right button: hold it, or click on and off.
- **Looks:** heavy robots, scouts, or some of each (menu; only for your own screen; both are equally easy to hit).
- **Robots:** everybody is a humanoid robot, each hunter in its own paint. You see which weapon it really holds, whether it is reloading, and it limps on a damaged leg. A badly damaged one gives off sparks. Visors glow, but dimmer when crouched.
- **The bell:** after four minutes without a fight it gives away roughly where everybody is.

Level, pictures and sounds are from [Freedoom](https://freedoom.github.io) 0.13.0 (licence and credits in `data/`). Nothing from id Software's Doom is in here.
