import {unionBeats as astaBeats,unionContacts} from "../engine/asta-super-acts";
import { entranceStagger } from "../engine/entrances";
import {johnnyScene} from '../engine/johnny-scenes';
import type { Match, HitEvent } from "../engine/combat";
import type { CentipedeCue } from "../engine/kaneki-centipede";
import { kingWill, xebecPressure } from "../engine/xebec-specials";
import { pandemoniumPrelude } from "../engine/xebec-pandemonium-acts";
import { pandemoniumBeats } from "../engine/xebec-pandemonium";
import { chainFinishes } from "../engine/kaneki-chain";
import { eventStage, isArenaEvent } from "../engine/arena-events";
import { cairoAwningDelay, cairoAwningLanded, cairoImpactAge } from "../engine/cairo-event";
import { eniesShotCount, eniesShotDelay, isEniesBombardment } from "../engine/enies-bombardment";
import { eventTiming } from "../engine/arena-events";
import { assistBeat, assistSpecs } from "../engine/arena-assists";
export type Cue =
  | "infiniteNail"
  | "yutaRing" | "yutaSeal" | "yutaSky" | "yutaSpeech" | "yutaRelay" | "yutaLadder" | "yutaRelease"
  | "introSword" | "introWatch" | "introPresence" | "introCloth"
  | "arenaWarning" | "arenaImpact" | "arenaDescent"
  | "arenaHorn" | "arenaCannon" | "arenaThunder" | "arenaCliff" | "arenaTraffic" | "arenaColumn" | "arenaWood" | "arenaRing" | "arenaMachine" | "arenaMana"
  | "arenaGlass" | "arenaCCG" | "arenaUkaku" | "arenaBrake"
  | "swing"
  | "hit"
  | "heavy"
  | "guard"
  | "counter"
  | "power"
  | "feedbackSpark"
  | "nrgImpact"
  | "nrgMetal"
  | "gravityPulse"
  | "sonicWave"
  | "kirinCharge"
  | "kirinThunder"
  | "knuckleSnap"
  | "centipede"
  | "chainBind"
  | "chainEscape"
  | "chainWhoosh"
  | "chainImpact"
  | "hakiPulse" | "hakiSovereign" | "hakiKing"
  | "rocksCut" | "rocksLift" | "solarIgnition" | "solarSurge"
  | "rocksGather" | "rocksSlash" | "rocksCrew" | "rocksNewgate" | "rocksKaido" | "rocksLinlin" | "rocksGate" | "rocksRupture"
  | "astaMeteor" | "astaUnion" | "astaCut" | "astaEquinox"
  | "round"
  | "fight"
  | "ko"
  | "menu";
export function effectCue(event: HitEvent): Cue {
  if (event.centipede) return "centipede";
  if (!event.blocked && (event.ben === "electric" || event.ben === "storm") &&
      (event.kind === "hit" || event.kind === "power")) return "feedbackSpark";
  if (!event.blocked && event.ben === "thermal" && event.kind === "hit") return "nrgImpact";
  if (!event.blocked && event.ben === "gravity") return "gravityPulse";
  if (!event.blocked && event.ben === "sonic") return "sonicWave";
  if (event.ben === "metal" && (event.kind === "hit" || event.kind === "counter")) return "nrgMetal";
  if (event.kind === "kirinCharge" || event.kind === "kirinThunder" || event.kind === "knuckleSnap") return event.kind;
  if (event.kind === "chainBind" || event.kind === "chainEscape" || event.kind === "chainWhoosh" || event.kind === "chainImpact") return event.kind;
  return event.kind === "guard"
    ? "guard"
    : event.kind === "counter"
      ? "counter"
      : event.kind === "power"
        ? "power"
        : event.kind === "ultimate" ||
            event.kind === "crescent" ||
            event.kind === "roadImpact" ||
            event.kind === "roadExplosion"
          ? "heavy"
          : "hit";
}
/** Original short synthesized sounds. No downloaded samples or autoplay. */
export class Sound {
  private budokaiCue = "";
  private assistCue = "";
  private arenaCue = "";
  private arenaShot = "";
  private introClock = -1;
  private rocksTick = -1;
  private astaTick = -1;
  private yutaTick=-1;
  private relayCue="";
  private yutaKind="";
  private hakiClocks = [-1, -1];
  enabled = true;
  volume = 0.25;
  lastCue: Cue | "" = "";
  private context?: AudioContext;
  private master?: GainNode;
  private noise?: AudioBuffer;
  private seen = new WeakSet<HitEvent>();
  private owner?: Match;
  private lastKnuckleFrame = -1;
  private lastCentipedeFrame = -1;
  private onlineRound?: string;
  private moves = ["", ""];
  private johnnyNailCasts = ["", ""];
  private johnnyLessonCue = "";
  private message = "";
  private musicGain?: GainNode;
  private musicTimer?: ReturnType<typeof setInterval>;
  private musicVolume = 0.18;
  private masterVolume = 0.5;
  private musicStep = 0;
  private bossMusic = false;
  private musicDucked = false;
  setMusicDucked(value: boolean) {
    if (this.musicDucked === value) return;
    this.musicDucked = value;
    this.applyVolume();
  }
  setBossMusic(value: boolean) {
    if (value !== this.bossMusic) this.musicStep = 0;
    this.bossMusic = value;
  }
  get available() {
    return typeof AudioContext !== "undefined";
  }
  get state() {
    return !this.available ? "unavailable" : (this.context?.state ?? "locked");
  }
  async unlock() {
    if (!this.available || !this.enabled) return;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = this.volume;
        this.master.connect(this.context.destination);
        this.musicGain = this.context.createGain();
        this.musicGain.connect(this.context.destination);
        this.applyVolume();
        this.noise = this.context.createBuffer(
          1,
          Math.floor(this.context.sampleRate * 0.22),
          this.context.sampleRate,
        );
        const samples = this.noise.getChannelData(0);
        let seed = 39;
        for (let i = 0; i < samples.length; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          samples[i] = ((seed / 4294967296) * 2 - 1) * (1 - i / samples.length);
        }
      }
      await this.context.resume();
      if (!this.musicTimer) {
        this.musicTimer = setInterval(() => this.musicNote(), 210);
      }
    } catch {
      /* A browser without audio still runs the whole game. */
    }
  }
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    this.applyVolume();
    if (enabled) void this.unlock();
  }
  setVolume(value: number) {
    this.volume = Math.max(0, Math.min(0.6, value));
    this.applyVolume();
  }
  private applyVolume() {
    if (this.master && this.context)
      this.master.gain.setTargetAtTime(
        this.enabled ? this.volume : 0,
        this.context.currentTime,
        0.015,
      );
    if (this.musicGain && this.context)
      this.musicGain.gain.setTargetAtTime(
        this.enabled ? this.masterVolume * this.musicVolume * (this.musicDucked ? 0.025 : 0.13) : 0,
        this.context.currentTime,
        0.02,
      );
  }
  configure(master: number, effects: number, music: number, muted: boolean) {
    this.masterVolume = master;
    this.volume = master * effects;
    this.musicVolume = music;
    this.enabled = !muted;
    this.applyVolume();
  }
  /** Original quiet arcade arpeggio, a separate bus from combat sounds. */
  private musicNote() {
    const ctx = this.context,
      bus = this.musicGain;
    if (
      !ctx ||
      !bus ||
      ctx.state !== "running" ||
      document.hidden ||
      !this.enabled ||
      !this.musicVolume
    )
      return;
    const sequence = this.bossMusic ? [33, 45, 36, 45, 40, 48, 41, 47, 33, 45, 36, 48, 39, 46, 40, 47] : [
      45, 52, 57, 60, 45, 52, 59, 64, 41, 48, 53, 57, 43, 50, 55, 59,
    ];
    const osc = ctx.createOscillator(),
      env = ctx.createGain(),
      at = ctx.currentTime;
    osc.type = "triangle";
    osc.frequency.value =
      440 * 2 ** ((sequence[this.musicStep++ % sequence.length] - 69) / 12);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(0.4, at + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
    osc.connect(env);
    env.connect(bus);
    osc.start(at);
    osc.stop(at + 0.2);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
  }
  play(cue: Cue, chain?: HitEvent["chain"], centipede?: CentipedeCue) {
    const ctx = this.context,
      master = this.master;
    if (!this.enabled || !ctx || !master || ctx.state !== "running") return;
    this.lastCue = cue;
    const now = ctx.currentTime;
    const tone = (
      from: number,
      to: number,
      duration: number,
      type: OscillatorType = "triangle",
      gain = 0.3,
      delay = 0,
    ) => {
      const oscillator = ctx.createOscillator(),
        envelope = ctx.createGain(),
        at = now + delay;
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(from, at);
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(20, to),
        at + duration,
      );
      envelope.gain.setValueAtTime(0.0001, at);
      envelope.gain.exponentialRampToValueAtTime(gain, at + 0.004);
      envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      oscillator.connect(envelope);
      envelope.connect(master);
      oscillator.start(at);
      oscillator.stop(at + duration + 0.02);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
    };
    if (cue === "infiniteNail") {
      tone(1900, 110, .22, "sawtooth", .15);
      tone(730, 1460, .13, "triangle", .2);
      tone(180, 65, .26, "sine", .35, .04);
    } else if (cue === "arenaHorn") {
      tone(147, 164, .32, "triangle", .12); tone(220, 196, .35, "sine", .07, .08);
    } else if (cue === "arenaCannon") {
      tone(137, 28, .32, "sawtooth", .25); tone(382, 94, .09, "square", .09);
    } else if (cue === "arenaThunder") {
      tone(71, 24, .8, "sawtooth", .14); tone(990, 210, .08, "square", .08);
    } else if (cue === "arenaCliff") {
      tone(81, 23, .65, "sawtooth", .18); tone(153, 42, .3, "triangle", .13);
    } else if (cue === "arenaTraffic") {
      tone(210, 490, .24, "sawtooth", .12); tone(760, 220, .11, "square", .13, .12);
    } else if (cue === "arenaBrake") {
      tone(1360, 380, .42, "sawtooth", .12); tone(167, 65, .27, "triangle", .13, .15);
    } else if (cue === "arenaColumn") {
      tone(231, 48, .3, "triangle", .2); tone(395, 98, .1, "square", .07);
    } else if (cue === "arenaWood") {
      tone(317, 113, .19, "sawtooth", .12); tone(670, 261, .04, "square", .07, .08);
    } else if (cue === "arenaRing") {
      tone(840, 760, .18, "sine", .09); tone(187, 62, .15, "triangle", .13);
    } else if (cue === "arenaMachine") {
      tone(240, 680, .2, "square", .1); tone(510, 122, .15, "triangle", .14, .1);
    } else if (cue === "arenaMana") {
      tone(842, 1260, .16, "sine", .12); tone(1190, 470, .24, "triangle", .1, .07);
    } else if (cue === "arenaGlass") {
      tone(1510, 920, .035, "square", .08); tone(2140, 1380, .08, "triangle", .07, .04);
    } else if (cue === "arenaCCG") {
      tone(780, 160, .055, "square", .11); tone(174, 64, .09, "triangle", .09);
    } else if (cue === "arenaUkaku") {
      tone(640, 190, .13, "sawtooth", .09); tone(1260, 610, .07, "triangle", .06, .03);
    } else if (cue === "arenaWarning") {
      tone(360, 420, .1, "triangle", .16);
      tone(420, 360, .12, "triangle", .13, .18);
    } else if (cue === "arenaImpact") {
      tone(105, 32, .26, "sawtooth", .22);
      tone(210, 54, .15, "triangle", .18);
    } else if (cue === "arenaDescent") {
      tone(185, 24, .7, "sawtooth", .15);
    }
    if (
      ["swing", "hit", "heavy", "guard", "counter", "power", "kirinThunder", "knuckleSnap", "chainWhoosh", "chainImpact", "centipede"].includes(cue) &&
      this.noise
    ) {
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        envelope = ctx.createGain();
      const duration = centipede === "ground" ? .21 : centipede === "fall" ? .15 : cue === "knuckleSnap" ? 0.026 : cue === "swing" ? 0.085 : cue === "heavy" || cue === "kirinThunder" ? 0.18 : 0.1;
      source.buffer = this.noise;
      filter.type = cue === "knuckleSnap" ? "bandpass" : cue === "swing" ? "highpass" : "lowpass";
      filter.frequency.value =
        centipede === "ground" ? 580 : centipede === "grip" ? 2650 : cue === "knuckleSnap" ? 2700 : cue === "swing" ? 1700 : cue === "guard" ? 5500 : 1700;
      envelope.gain.setValueAtTime(cue === "knuckleSnap" ? 0.9 : cue === "swing" ? 0.18 : 0.45, now);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      source.connect(filter);
      filter.connect(envelope);
      envelope.connect(master);
      source.start(now);
      source.stop(now + duration);
      source.onended = () => {
        source.disconnect();
        filter.disconnect();
        envelope.disconnect();
      };
    }
    if (cue === "centipede" && centipede) {
      const strokes: Record<CentipedeCue, [number, number, number, OscillatorType, number]> = {
        activation: [173,63,.22,"triangle",.36], transform: [96,179,.26,"sawtooth",.15],
        lash: [509,125,.095,"triangle",.29], launch: [212,484,.18,"square",.16],
        grip: [257,83,.12,"triangle",.32], fall: [520,59,.34,"sawtooth",.18],
        ground: [123,28,.48,"triangle",.58], release: [139,45,.19,"sine",.27],
        wall: [305,52,.15,"square",.17],
      };
      tone(...strokes[centipede]);
      if (centipede === "ground") tone(760,94,.10,"square",.15);
    } else if (cue === "knuckleSnap") {
      tone(1200, 550, .027, "triangle", .31);
    } else if (cue === "chainBind") {
      tone(310, 96, .075, "triangle", .31);
    } else if (cue === "chainEscape") {
      tone(590, 915, .12, "triangle", .26);
    } else if (cue === "chainWhoosh") {
      tone(chain === "spin" || chain === "lasso" ? 280 : 147, 420, .11, "sine", .22);
    } else if (cue === "chainImpact") {
      const slam = chain && chainFinishes[chain].slam;
      const toneStart = chain === "meteor" ? 104 : chain === "centipede" ? 128 :
        chain === "embrace" ? 225 : chain === "pendulum" ? 170 : 205;
      tone(toneStart, slam ? 39 : 72, slam ? .21 : .095, "triangle", slam ? .51 : .36);
      if (slam || chain === "spin") tone(380, 80, .08, "square", .12);
    } else if (cue === "feedbackSpark") {
      tone(620, 94, .11, "square", .13);
      tone(180, 38, .13, "triangle", .27);
    } else if (cue === "gravityPulse") {
      tone(108, 45, .17, "sine", .33);
      tone(221, 94, .12, "triangle", .19, .024);
    } else if (cue === "sonicWave") {
      tone(745, 491, .094, "triangle", .24);
      tone(520, 264, .12, "sine", .21, .04);
    } else if (cue === "nrgMetal") {
      tone(187, 48, .12, "triangle", .43);
      tone(1450, 680, .075, "square", .075);
      tone(780, 350, .14, "sine", .17);
    } else if (cue === "nrgImpact") {
      tone(172, 38, .16, "triangle", .38);
      tone(330, 87, .09, "sawtooth", .09);
    } else if (cue === "kirinCharge") {
      tone(91, 47, .42, "triangle", .30);
      tone(330, 1150, .12, "sawtooth", .075, .12);
    } else if (cue === "kirinThunder") {
      tone(146, 34, .52, "triangle", .56);
      tone(1200, 230, .095, "square", .14);
    } else if (cue === "guard" || cue === "counter")
      tone(cue === "guard" ? 1250 : 1650, 700, 0.12, "sine", 0.2);
    else if (cue === "hit" || cue === "heavy")
      tone(
        cue === "heavy" ? 170 : 230,
        45,
        cue === "heavy" ? 0.18 : 0.1,
        "triangle",
        0.5,
      );
    else if (cue === "power") {
      tone(160, 650, 0.3, "sawtooth", 0.12);
      tone(330, 990, 0.28, "sine", 0.15);
    } else if (cue === "hakiPulse") {
      tone(112,42,.21,"triangle",.43);
    } else if (cue === "hakiSovereign") {
      tone(99,29,.55,"triangle",.53);
      tone(514,118,.18,"sawtooth",.1);
    } else if (cue === "hakiKing") {
      tone(73,29,.43,"triangle",.46);
      tone(66,26,.55,"triangle",.55,.133);
      tone(56,24,.71,"triangle",.63,.283);
      tone(168,43,.63,"sine",.24,.283);
    } else if (cue === "rocksCut") {
      tone(880, 224, .12, "sawtooth", .11);
      tone(131, 51, .2, "triangle", .28);
    } else if (cue === "rocksLift") {
      tone(213, 881, .20, "triangle", .32);
      tone(163, 66, .26, "sawtooth", .13);
    } else if (cue === "solarIgnition") {
      tone(330, 573, .45, "sine", .22);
      tone(417, 869, .32, "triangle", .16, .08);
    } else if (cue === "solarSurge") {
      tone(234, 49, .48, "triangle", .43);
      tone(706, 123, .53, "sawtooth", .16);
      tone(911, 218, .26, "sine", .26, .12);
    } else if (cue === "rocksGather") {
      tone(56, 139, 1.18, "triangle", .38);
      tone(165, 522, .9, "sawtooth", .06, .38);
    } else if (cue === "rocksSlash") {
      tone(930, 96, .21, "sawtooth", .18);
      tone(152, 29, .72, "triangle", .62, .035);
    } else if (cue === "rocksCrew") {
      tone(164, 155, .42, "triangle", .31);
      tone(219, 196, .56, "triangle", .25, .18);
      tone(311, 293, .59, "triangle", .22, .38);
    } else if (cue === "rocksNewgate") {
      tone(53, 31, .83, "sine", .58);
      tone(296, 58, .46, "triangle", .48, .04);
      tone(1030, 271, .26, "sawtooth", .12, .09);
      tone(155, 37, .21, "triangle", .31, .2);
    } else if (cue === "rocksKaido") {
      tone(1214, 131, .15, "sawtooth", .19);
      tone(178, 34, .37, "square", .17, .04);
      tone(81, 29, .55, "triangle", .54, .09);
    } else if (cue === "rocksLinlin") {
      tone(392, 535, .29, "triangle", .26);
      tone(523, 710, .26, "sine", .29, .085);
      tone(813, 112, .43, "triangle", .31, .18);
    } else if (cue === "rocksGate") {
      tone(41, 75, .79, "triangle", .47);
      tone(94, 61, .56, "sawtooth", .09, .36);
    } else if (cue === "rocksRupture") {
      tone(1450, 181, .18, "square", .12);
      tone(149, 24, 1.03, "triangle", .72);
      tone(73, 30, .74, "sawtooth", .17, .24);
      tone(310, 63, .38, "triangle", .22, .43);
    } else if (cue === "introSword") {
      tone(1200,370,.12,"sawtooth",.06);tone(1210,780,.16,"sine",.08);
    } else if (cue === "introWatch") {
      tone(680,920,.06,"square",.06);tone(1020,800,.07,"sine",.08,.07);
    } else if (cue === "introPresence") {
      tone(65,45,.22,"triangle",.14);tone(140,100,.18,"sine",.07,.04);
    } else if(cue==="yutaRing"){
      tone(1040,1560,.18,"sine",.09);tone(780,1040,.24,"triangle",.05,.08);
    } else if(cue==="yutaSeal"){
      tone(70,42,.46,"triangle",.18);tone(420,140,.3,"sawtooth",.04,.08);
    } else if(cue==="yutaSky"){
      tone(1450,320,.15,"sine",.09);tone(2400,700,.1,"triangle",.05,.06);
    } else if(cue==="yutaSpeech"){
      tone(130,95,.18,"sawtooth",.07);tone(260,190,.18,"triangle",.07);tone(520,380,.18,"sine",.04);
    } else if(cue==="yutaRelay"){
      tone(180,48,.16,"triangle",.17);tone(560,90,.08,"sawtooth",.05);
    } else if(cue==="yutaLadder"){
      tone(220,880,.62,"sine",.11);tone(660,1320,.7,"triangle",.07,.06);tone(990,1980,.8,"sine",.05,.12);
    } else if(cue==="yutaRelease"){
      tone(880,220,.4,"sine",.08);tone(110,55,.35,"triangle",.08);
    } else if (cue === "introCloth") {
      tone(200,110,.08,"triangle",.04);
    } else if (cue === "round") {
      tone(440, 440, 0.11);
      tone(660, 660, 0.13, "triangle", 0.3, 0.14);
    } else if (cue === "fight") {
      tone(660, 990, 0.14);
      tone(990, 1320, 0.17, "triangle", 0.3, 0.1);
    } else if (cue === "ko") {
      tone(220, 55, 0.45, "sawtooth", 0.16);
      tone(330, 110, 0.5, "triangle", 0.2, 0.07);
    } else if (cue === "astaMeteor") {
      tone(380,55,.24,"sawtooth",.21);tone(90,33,.32,"triangle",.28,.02);
    } else if (cue === "astaUnion") {
      tone(65,170,.38,"sawtooth",.16);tone(130,260,.32,"triangle",.14,.10);
    } else if (cue === "astaCut") {
      tone(920,110,.09,"sawtooth",.18);tone(150,60,.13,"triangle",.2,.02);
    } else if (cue === "astaEquinox") {
      tone(1200,65,.17,"sawtooth",.24);tone(70,28,.48,"triangle",.30,.025);
    } else if (cue === "menu") tone(660, 880, 0.06, "sine", 0.15);
  }
  tick(match: Match, onlineRound?: string) {
    const lessonScene=johnnyScene(match);
    if(lessonScene){
      const marker=[1,90,164,215,236,300,378,480,551,600,660,700,834,864,894,1005,1020,1110].filter(t=>t<=lessonScene.age).at(-1)??0;
      const key=match.round+":"+lessonScene.owner+":"+marker;
      if(key!==this.johnnyLessonCue){
        this.johnnyLessonCue=key;
        if(marker===236)this.play("nrgMetal");
        else if([90,378,480,600,660].includes(marker))this.play(marker===480?"introCloth":"introPresence");
        else if([164,215,551,700,834,864,894,1005,1110].includes(marker))this.play(marker===1110?"infiniteNail":"heavy");
      }
    }else this.johnnyLessonCue="";
    if (this.owner !== match) this.johnnyNailCasts = ["", ""];
    match.fighters.forEach((f, seat) => {
      const lesson = f.johnny?.field.lesson;
      if (!lesson?.launched) return;
      const key = `${match.round}:${lesson.cast}`;
      if (this.johnnyNailCasts[seat] === key) return;
      this.johnnyNailCasts[seat] = key;
      this.play("infiniteNail");
    });
    const activeAssist=match.arena.assists?.active;
    if(activeAssist&&!activeAssist.decorative&&!match.temporal.active){const phase=assistBeat(activeAssist).phase,key=`${match.round}:${activeAssist.serial}:${phase}`;if(key!==this.assistCue){this.assistCue=key;if(phase==="prepare")this.play("arenaWarning");else if(phase==="attack"){const cue=assistSpecs[activeAssist.id].cue;this.play(cue==="electric"?"feedbackSpark":cue==="ice"?"arenaGlass":cue==="void"?"introPresence":cue==="emerald"?"arenaMana":cue==="wind"?"chainWhoosh":"arenaImpact");}}}
    const tournament=match.arena.budokai?.sequence;
    if(tournament){
      const beats=tournament.kind==="wish"?[0,70,120,225,310,390]:tournament.kind==="departure"?[0,35,70,150]:[0,35,90],beat=beats.filter(n=>n<=tournament.tick).at(-1)??0,key=`${match.round}:${tournament.kind}:${beat}`;
      if(key!==this.budokaiCue){this.budokaiCue=key;this.play(tournament.kind==="wish"?beat===120?"introPresence":beat===310?"arenaMana":"arenaRing":tournament.kind==="departure"?beat===35?"arenaImpact":"introPresence":"arenaMana");}
    }else this.budokaiCue="";
    const environmental = isArenaEvent(match.arena.hazard) ? match.arena.hazard : undefined;
    const arenaCue = match.arena.god?.transition ? `god:${match.arena.god.transition.from}:${match.arena.god.transition.to}` : match.arena.ben?.lift ? `ben-lift:${match.arena.ben.liftSerial}` : match.arena.dojo?.transition ? `dojo:${match.arena.dojo.serial}` : match.arena.transition ? `descent:${match.arena.level}` : environmental ? `${environmental.serial}:${environmental.stage}:${match.arena.level}` :
      `${match.arena.eventSerial}:${match.arena.hazard?.phase ?? "none"}:${match.arena.level}`;
    if (arenaCue !== this.arenaCue) {
      if (match.arena.god?.transition) this.play("arenaDescent");
      else if (this.arenaCue.startsWith("god:")) this.play("arenaImpact");
      else if (match.arena.ben?.lift) this.play("arenaMachine");
      else if (this.arenaCue.startsWith("ben-lift") && match.arena.ben) this.play("introPresence");
      else if (match.arena.dojo?.transition) this.play(match.arena.dojo.transition.impact ? "arenaWood" : "introCloth");
      else if (this.arenaCue.startsWith("dojo:")) this.play("arenaImpact");
      else if (match.arena.transition) this.play("arenaDescent");
      else if (environmental && ["preparation", "action", "impact"].includes(environmental.stage)) {
        const cues: Record<string, Cue> = { "buster-call": "arenaCannon", "concentrated-salvo": "arenaCannon", storm: "arenaThunder", "ccg-raid": "arenaCCG", "cafe-rattle": "arenaGlass", "cafe-intervention": "arenaUkaku", "canyon-shock": "arenaCliff", "car-crash": "arenaTraffic", "column-collapse": "arenaColumn", "roof-collapse": "arenaCliff", "masonry-fall": "arenaColumn", "timber-break": "arenaWood", "ki-flare": "arenaMana", "ring-shockwave": "arenaRing", "ki-crossfire": "arenaRing", "snake-pulse": "arenaMana", "spirit-gust": "introCloth", "alien-overload": "arenaMachine", "mana-fracture": "arenaMana", "alien-sign": "arenaMachine", "pressure-pipe": "arenaMachine", "cargo-cart": "arenaTraffic", "smoothie-spill": "arenaMana", "smoothy-sign": "arenaWood", "patio-collapse": "arenaWood", "delivery-cart": "arenaTraffic" };
          Object.assign(cues, { "naval-cannon": "arenaCannon", "cliff-rockfall": "arenaCliff", "pier-collapse": "arenaWood", "deck-collapse": "arenaWood", "cargo-roll": "arenaWood", "valley-collapse": "arenaCliff" });
          this.play(environmental.kind === "car-crash" ? environmental.stage === "preparation" ? "arenaHorn" : environmental.stage === "action" ? "arenaBrake" : "arenaGlass" : environmental.stage === "preparation" && isEniesBombardment(environmental.kind) ? "arenaHorn" : environmental.stage === "preparation" && environmental.kind === "ccg-raid" ? "arenaWarning" : cues[environmental.kind] ?? "arenaWarning");
      }
      else if (match.arena.hazard?.phase === "warning") this.play("arenaWarning");
      else if (match.arena.hazard?.phase === "active" || match.arena.level && this.arenaCue.startsWith("descent")) this.play("arenaImpact");
      this.arenaCue = arenaCue;
    }
    if (environmental && isEniesBombardment(environmental.kind) && environmental.stage === "action") {
      const shotTick = eventStage(match.arena, environmental).tick, key = `${environmental.serial}:${environmental.age}`;
      if (Array.from({ length: eniesShotCount(environmental) - 1 }, (_, n) => eniesShotDelay(environmental, n + 1)).includes(shotTick) && this.arenaShot !== key) { this.play("arenaCannon"); this.arenaShot = key; }
    }
      if (environmental && ["cargo-cart", "delivery-cart"].includes(environmental.kind) && !environmental.vehicleCross && environmental.stage === "aftermath") {
        const tick = eventStage(match.arena, environmental).tick, key = `${environmental.serial}:${environmental.age}`;
        if ([0, 24, 48, 72].includes(tick) && this.arenaShot !== key) { this.play("arenaWarning"); this.arenaShot = key; }
      }
      if (environmental?.kind === "car-crash") {
        const age = cairoImpactAge(environmental, eventTiming(match.arena, environmental)), key = `cairo:${environmental.serial}:${age}`;
        if ([cairoAwningDelay, cairoAwningLanded].includes(age) && this.arenaShot !== key) {
          this.play(age === cairoAwningDelay ? "arenaWood" : "arenaImpact"); this.arenaShot = key;
        }
      }
    if(this.owner!==match || match.intro.tick<this.introClock) this.introClock=match.intro.tick-1;
    if(match.phase==="intro" && match.intro.full && !match.intro.skipped) {
      const cues:Record<string,[number,Cue][]>= {
        samurai:[[44,"introSword"]],dio:[[64,"introPresence"]],goku:[[36,"introCloth"]],
        luffy:[[26,"introCloth"]],sasuke:[[45,"introCloth"]],kaneki:[[52,"introCloth"],[84,"introPresence"]],
        ben:[[45,"introWatch"]],xebec:[[36,"introPresence"],[66,"introSword"]],asta:[[28,"introPresence"],[48,"introSword"]],
        yuta:[[36,"introCloth"],[58,"introPresence"]],
      };
      match.fighters.forEach((f,seat)=>{
        for(const [age,cue]of cues[f.data.id]??[]) {
          const at=age+(seat?entranceStagger:0);
          if(at>this.introClock && at<=match.intro.tick)this.play(cue);
        }
      });
    }
    this.introClock=match.intro.tick;
    const ticks = match.pandemonium?.tick ?? -1;
    const beats = pandemoniumBeats;
    const kingSilence = !match.cinematicActive && match.fighters.some(f => f.moveId === kingWill && f.state === "attack" && f.stateFrame < 56);
    const unionTick = match.astaUnion?.tick ?? -1;
this.setMusicDucked(!!lessonScene && ['silence','fall','thanks','lesson'].includes(lessonScene.phase) || unionTick >= astaBeats.liebe && unionTick < astaBeats.slayer || unionTick >= astaBeats.charge && unionTick < astaBeats.impact || kingSilence || ticks >= 0 && (ticks >= beats.uppercut && ticks < beats.cut || ticks >= beats.flight && ticks < beats.quake || ticks >= beats.rush && ticks < beats.rupture));
    if (ticks >= 0 && ticks > this.rocksTick) {
      const cues: [number, Cue][] = [...pandemoniumPrelude.map(({ tick, angle }): [number, Cue] =>
        [tick, angle === "rising" ? "rocksLift" : "rocksCut"]), [beats.lift, "rocksGather"], [beats.cut, "rocksSlash"],
        [beats.quake, "rocksNewgate"], [beats.club, "rocksKaido"], [beats.reveal, "rocksLinlin"],
        [beats.flare, "solarIgnition"], [beats.soul, "solarSurge"],
        [beats.regroup, "rocksCrew"], [beats.gates, "rocksGate"], [beats.rupture, "rocksRupture"]];
      for (const [at, cue] of cues)
        if (at > this.rocksTick && at <= ticks) this.play(cue);
    }
    this.rocksTick = ticks;
    if(this.owner !== match || unionTick < this.astaTick) this.astaTick=-1;
    if(unionTick>=0 && unionTick>this.astaTick) {
      const cues:[number,Cue][]=[...unionContacts.map(h=>[h.tick,h.kind==="explosion"?"astaEquinox":h.kind==="meteorite"?"astaMeteor":"astaCut"] as [number,Cue]),[astaBeats.union,"astaUnion"],[astaBeats.pact,"astaUnion"],[astaBeats.release,"astaCut"]];
      for(const [at,cue]of cues)if(at>this.astaTick&&at<=unionTick)this.play(cue);
    }
    this.astaTick=unionTick;
    const yuta=match.yutaScene,yt=yuta?.tick??-1;
    if(this.owner!==match||this.yutaKind!==(yuta?.kind??"")||yt<this.yutaTick)this.yutaTick=yt>0?yt-1:-1;
    if(yuta&&yt>this.yutaTick){
      const cues:[number,Cue][]=yuta.kind==="manifest"?[[12,"yutaRing"],[34,"yutaSeal"]]:[[0,"yutaSeal"],[32,"yutaRing"],[88,"yutaRelay"],[102,"swing"],[119,"swing"],[136,"swing"],[150,"yutaRelay"],[170,"yutaRelay"],[191,"yutaRelay"],[212,"yutaRelay"],[236,"swing"],[250,"yutaRelay"],[266,"swing"],[283,"swing"],[300,"yutaRelay"],[317,"yutaSky"],[337,"yutaRelay"],[362,"yutaSky"],[390,"yutaSpeech"],[414,"yutaSky"],[446,"yutaSeal"],[475,"yutaLadder"],[493,"yutaLadder"],[550,"yutaRelease"]];
      for(const [at,cue]of cues)if(at>this.yutaTick&&at<=yt)this.play(cue);
    }
    this.yutaTick=yt;this.yutaKind=yuta?.kind??"";
    const relay=match.yutaRelayScene,owner=relay&&match.fighters[relay.owner],q=owner?.yuta?.relay.qte;
    const relayCue=relay&&q?`${relay.id}:${q.index}:${q.result}:${relay.impacts.length}:${relay.phase}`:"";
    if(relayCue&&relayCue!==this.relayCue&&relay&&q){
      if(relay.phase==='release')this.play('yutaRelease');
      else if(relay.phase==='action'&&relay.hold)this.play(q.resolved?.action==='fold'?'yutaSky':q.resolved?.action==='speech'?'yutaSpeech':'yutaRelay');
      else if(relay.phase==='action')this.play(q.result==='PERFECT'?'yutaRing':'swing');
    }
    this.relayCue=relayCue;
    if (this.owner !== match) {
      this.owner = match;
      this.moves = ["", ""];
      this.hakiClocks = [-1, -1];
      this.message = "";
      this.seen = new WeakSet();
      if (!onlineRound || onlineRound !== this.onlineRound) this.lastKnuckleFrame = this.lastCentipedeFrame = -1;
      this.onlineRound = onlineRound;
    }
    for (const event of match.events)
      if (!this.seen.has(event)) {
        this.seen.add(event);
        if (event.knuckleFrame !== undefined) {
          if (event.knuckleFrame <= this.lastKnuckleFrame) continue;
          this.lastKnuckleFrame = event.knuckleFrame;
        }
        if (event.centipede) {
          if (event.centipede.frame <= this.lastCentipedeFrame) continue;
          this.lastCentipedeFrame = event.centipede.frame;
        }
        this.play(effectCue(event), event.chain, event.centipede?.cue);
      }
    match.fighters.forEach((f, i) => {
      const move = f.state === "attack" ? f.moveId : "";
      const haki = xebecPressure(move);
      if (haki && f.stateFrame >= haki.release && this.hakiClocks[i] < haki.release)
        this.play(move === kingWill ? "hakiKing" : move === "xebecSovereign" ? "hakiSovereign" : "hakiPulse");
      this.hakiClocks[i] = haki ? f.stateFrame : -1;
      if (move && move !== this.moves[i] && !haki) this.play("swing");
      this.moves[i] = move;
    });
    if (match.message !== this.message) {
      this.message = match.message;
      if (match.message.startsWith("ROUND")) this.play("round");
      else if (match.message === "LUTEM!") this.play("fight");
      else if (match.message === "K.O.") this.play("ko");
    }
  }
}
