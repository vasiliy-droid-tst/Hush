# Hush (working title)

A slow, careful hunt in Doom's kind of places: light and noise matter more than speed. Runs in the browser, on PC and phone.
Play it: `./play.sh`, then http://localhost:8600

**First version:** one level (Freedoom 2, MAP02), one hunter at a time, played by the computer. No online play yet.

- **Moving:** walking is heard some way off, running about four times as far, crouching not at all. Running uses stamina; empty it and you pant aloud.
- **Seeing sounds:** marks on a ring round the middle of the screen point to what you hear: steps (white), shots (red), doors and lifts (blue), the rest (gold). Stronger means nearer. Behind a corner they point to the opening the sound comes through.
- **Crouching:** a third less damage (not to the head), harder to see, doors open quietly.
- **Peeking (Q/E, at a corner):** only your sight goes round the corner. You cannot be hit there, but you cannot walk or shoot either, and you see less to the sides.
- **Wounds:** legs slow you and make you limp and bleed; arms make reloading, switching and searching slower; a blow to the head blurs sight and hearing for a while.
- **Supplies:** everybody starts with the same: pistol (20 bullets), shotgun (8 shells), a medkit, a noise maker, light armour. More only from the fallen: hold F by a body, then choose.
- **Medkit:** health, or arms and legs. Not both.
- **The bell:** after four minutes without a fight it gives away roughly where everybody is.

Level, pictures and sounds are from [Freedoom](https://freedoom.github.io) 0.13.0 (licence and credits in `data/`). Nothing from id Software's Doom is in here.
