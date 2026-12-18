# Johnny Joestar & Gyro 3.0 — YBA-inspired Super, scale fix, and meaningful support

**Basis:** PR #25, head previously verified at `7482d1e06224ea2e92fb30861249aea48af2ab47`. **Status:** implementation request, NOT a claim that this redesign has been implemented, compiled or tested. Do not merge into `main` until visually approved.

## Nonnegotiable character identity

Johnny remains a low-mobility crawling **zoner/mix-up**. No superjump, no QTE, no switch to Gyro. Ten limited nail rounds, tactical interrupted tea reload and limited healing, ACT1–3 holes and portals, temporary Slow Dancer and panic dismount on the second confirmed combo hit remain intact. Retain existing approved pixel art unless improving it. Gyro is a **contextual assist** that appears for specific Johnny-triggered actions; he neither stays idle onscreen nor initiates AI offense.

## Reference research — inspiration, not asset extraction

YBA Tusk ACT4 has Nail Shots, Golden Rectangle Nail, Wormhole Nails (redirect previous shots), Wormhole Uppercut, Nail Glide and the *Arigato Gyro* beatdown. YBA's Spin style contributes Steel Ball, Double Steel Balls, Whirling Steel Ball, Twisting Spin Punch, Golden Skin and chargeable Golden Spin. **Use recognizable mechanical ideas and pacing but original sprites, code and audio**, not ripped animation/sound.

- https://your-bizarre-adventure.fandom.com/wiki/Tusk_(Act_4)
- https://your-bizarre-adventure.fandom.com/wiki/Spin
- https://www.youtube.com/watch?v=WiCgAdt2kl0&t=143s (YBA Tusk ACT4 beatdown at 2:23 — reference for staging and rhythm)

## Priority 1: fix Tusk ACT4 size FOR REAL

The 2.0 PR reports **183 visible pixels against Samurai's standing 130**, ratio ~1.408. User says it is **still giant**. The number 183 is therefore NOT an acceptance target. Reduce normal full-body ACT4 to **about 135–145 visible game pixels** when the comparison Samurai is 130, target ~1.04–1.12× standing human. Re-evaluate visually with the user; do not blindly trust an assertion that it was 'fixed'.

In `src/render/johnny-scene-fx.ts`, `drawJohnnySceneCompanions` uses `draw(...act4...)` with atlas dimensions directly and the scene camera zooms to 1.13 in ORA. Add a **dedicated ACT4 render scale** with correctly anchored feet/pivot, applied to **all clips** (reveal/right/left/upper/finish), including `act4-impact-v2.png`. Inspect `src/render/johnny-animations.ts` and any non-super ACT4 render. Avoid clipping uppercut hands or cropping accessories. Verify silhouette remains full body in neutral camera. A deliberately framed facial/fist close-up can fill the screen **only as a cut-in**, not because ACT4's in-world body is giant.

**Proof needed:** side-by-side frame with Samurai standing, Johnny crawling, Gyro standing, ACT4 with baseline feet; actual alpha-bound silhouette in render and numeric ratio; repeat in the Super's strongest zoom and on both sides.

## Priority 2: Super R — 'Arigato Gyro: Infinite Rotation' redesigned

Current implementation roughly 245 total frames / 188 cinematic ticks with eight damage events, yet player finds it boring. Avoid simply reducing frame count or shaking same sprite. Target **~180–220 total frames from R to return**, only if it retains a high-quality, comprehensible sequence; tempo and unique poses matter more than absolute length.

**New choreography (indicative frame windows, adjust with testing):**
1. **Hit confirm / no automatic capture** (~0–20): close-range nailed opener or existing legitimate opener; on whiff/block the cinematic never starts, meter handled per engine rules.
2. **Gyro's Lesson 5** (~20–47): brief 2–3 shot interchange, Gyro spins a Steel Ball showing Golden Rectangle, transfers rotational timing to Johnny. This is a *meaningful assist* during the Super, not a clone standing idle.
3. **Slow Dancer / nail** (~47–75): one decisive hoofbeat/horse travel shot, fast golden ratio graphic and golden nail with clear trajectory. No horse duplication.
4. **ACT4 arrival + uppercut** (~75–103): correctly sized humanoid ACT4 manifests, real depth/impact, distinctive large uppercut that launches opponent.
5. **ORA beatdown** (~103–163): camera changes angles, alternating distinct hand, torso, impact poses, side-switch in scene framing, speed ramp, 1–2 heavier accent blows. No endless 6-frame looping identical fists; no QTE or dead time.
6. **'Arigato, Gyro' + Infinite Rotation finish** (~163–205): brief emotional pause with Johnny/Gyro, ACT4 drills in one crushing final punch; compact spiraling distortion in victim and decisive knock-away, short return.

Keep Johnny's original crawling locomotion outside cinematic, opponent target consistency, hitstop/damage cap around established 335 neutral (rebalance after visual redesign), knockdown resolution and deterministic replay. Camera shakes ONLY on authored actual impacts; avoid overexposing flashes, thick geometric boxes, or generic particles. No proprietary voice or SFX extraction.

## Priority 3: Gyro must be tactically valuable, not 'one bonus hit'

Current `src/engine/johnny-assist.ts` requests from `g.x=-85` or `1365`, travels toward Johnny at **19 px per simulation tick**, then waits ~18 action ticks before launch. Across a wide arena this can mean **dozens of frames of extra latency**. **Fix that first.** He must arrive in a clear **6–12-frame contextual assist entrance** near Johnny's side (not teleport onto opponent) with original dash/Spin entrance visual. The visible launch must still have consistent startup and a counterable hitbox. Staging off-camera or through a physically animated entrance is fine, but do not needlessly run the full 1280px width from world edge before every attack. Exit must be similarly swift without prolonged cooldown hostage waiting for a decorative run off-screen. Preserve ball return state independently.

Implement differentiated assists with *effects other than a single extra damage hit*, using existing two physical Steel Balls:

| Assist | Johnny triggers | What Gyro actually changes | Opponent counterplay |
|---|---|---|---|
| **Golden Ricochet** | Nail Barrage / cancel | Redirects next **existing** nail through an angled ricochet; creates a second lane instead of a duplicated free hit | Readable ricochet timing; dash or block |
| **Wormhole Mark** | ACT2/ACT3 setup | Marks a valid spot/enemy contact with Spin so a MISSED nail may be redirected once via a visible wormhole (YBA Wormhole Nails-inspired) | Brief marker duration, block/dodge, no homing forever |
| **Steel Ball Launcher** | low heavy / anti-air | Converts a confirmed anti-air hit into a short nail follow-up window, no auto-combo | Defend/whiff punish on early commit |
| **Whirling Steel Ball** | deliberate pressure move / Golden Tandem | Small short-lived rotating zone at mid-range, forcing positional decision and limited bullet-cover, **NOT** a giant always-on tornado or infinite hit loop | Zone expires, can jump/retreat/defend, cooldown |
| **Twisting Spin Recoil** | Johnny's backdash defensive call | Pushback or debuff on a legitimate contact to give Johnny room to crawl or reload, NOT an instant combo-break or invincibility | Punishable startup, spacing requirement, recovery |
| **Golden Guard** | manually timed defense/counter action | Can absorb or deflect **one eligible projectile** for Johnny if correctly timed; Gyro exits afterward. Not automatic, not for grabs/Supers | Feints, attacks from other angle, cooldown |
| **Double Steel Ball** | deliberate alternate follow-up and both balls ready | Split trajectories/high vs low height with distinct timing; pressure/mix-up and launch opportunity without guaranteed unblockable | Separate readable timings; availability of BOTH balls required |
| **Spin Transfer** | Johnny uses Golden Rectangle Drill/Tandem with ready Gyro | Next valid nail receives a property (angle/piercing/short guard pressure), not just raw damage; consumes resource and has expiry | Can block/dodge; no stacking infinite buffs |

These are **design targets, not a demand to add eight new command keys**. Fit the nine specials and J/K/L/directions. Implement at least **four mechanically distinct** assists first (ricochet/launcher/defensive recoil/whirling or mark), and ensure each changes the *situation* (trajectory, position, timing, defense, cancel option), not just adds 1 hit. Others may be contextual variants. Maintain one Gyro action at once, two balls maximum, real projectiles, deterministic snapshots, resource and cooldown gates.

Use the existing `johnny-assist.ts`, `johnny-powers.ts`, `johnny-team.ts` and `johnny-horse.ts` state machines; alter `src/render/johnny-fx.ts` to render entrances and spin behaviors. Gyro must not be player-switchable, permanently visible or an AI combo breaker. **Do not remove the user's tea reload or horse panic feature.**

## Specials: YBA ideas translated to M.S.F.D.

- **Nail Glide:** low friction forward/back reposition from Johnny's nails, short and punishable, no free full-speed running or superjump. May be integrated with existing low dash or a directional cancel, not an extra always-on mobility button.
- **Wormhole Nails:** one-time redirect of a recent missed nail, with visible exit and NO through-wall or full-screen guaranteed tracking. Costs/respects ammo.
- **Wormhole Uppercut:** ACT3-assisted near/mid-range anti-approach/whiff punish; clear emergence location, capped vertical reach and follow-up, blockable or otherwise counterable.
- **Golden Rectangle Nail:** strong precision shot with readable preparation and knockdown/guard pressure balanced against cost.
- **Nail Barrage:** directional/trajectory choice and proper rotation frames; no auto-aim.
- **Tea Reload:** retain manually cancelable 10 max ammo and small healing cap; support pressure from Gyro is not guaranteed protection while drinking.

## Acceptance criteria

- Single playable Johnny, no permanent Gyro, no Johnny QTE.
- ACT4 **visibly scaled down** to target (~135–145 visible px against Samurai 130 at same camera, then visual approval); ACT4 uppercut/finish frames align.
- Super has 6 distinguishable phases, punch animation variety, film-like camera, decisive emotional beat and exciting Infinite Rotation finish; no dead time, missing cels, sprite blurring or duplicate damage.
- Gyro is useful in **at least 4 distinct ways** beyond damage; show an anti-air launcher→nail, zoning ricochet, defensive reposition and setup/mix-up.
- Real gameplay clip from Training + Super recording (both facings) + full-body scale comparison screenshot + side-by-side of current/v3, not just tests.
- TypeScript, unit, Chromium, LAN same-frame hash and XAMPP when actually available. Preserve Yuta/Rika, other characters and global anti-infinite rules. Address inherited unrelated Yuta failures separately, do not claim green full suite.
- Commit on the EXISTING PR #25 branch, no force push, no merge to main without user approval.

**Implementation order:** (1) scale and cinematic direction; (2) assist travel/timing; (3) meaningful assist mechanics + specials; (4) effects/audio/visual validation; (5) regression tests and evidence.