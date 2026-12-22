import {johnnySceneCamera,drawJohnnySceneCompanions,drawJohnnySceneEffects,drawJohnnySuperLabel,drawJohnnyLessonBackground} from './johnny-scene-fx';
import {johnnyScene} from '../engine/johnny-scenes';
import { entranceAnimationSets } from "./entrance-animations";
import { entranceAge, introStage } from "../engine/entrances";
import { entranceHidden, drawEntranceBehind, drawEntranceFront, drawAstaEntrance, drawEntranceTitles } from "./entrance-fx";
import {equinoxCut} from "./asta-equinox-geometry";
import { astaUnionConfig, astaUnionScene } from "../engine/asta-super";
import { astaSuperSheets, drawAstaUnionBackdrop, drawLiebeManifestation, drawAstaUnionLocal, drawAstaUnionImpact, drawAstaUnionScreen } from "./asta-super-fx";
import { arenaAssetUrl, assetBase, withArenaRevision } from "../asset-base";
import { drawArena } from "./arena";
import { drawArenaLife } from "./arena-life";
import { registerArenaSheet } from "./arena-registration";
import { drawBudokaiBackground, drawBudokaiCutscene, drawBudokaiWorldFx, tournamentWideScale } from "./budokai-fx";
import { drawCairoBackground, drawCairoAccess } from "./cairo-world";
import { drawAssistEffects } from "./arena-assists";
import { assistBeat } from "../engine/arena-assists";
import { arenaLayouts, descentProgress, lowerLevelOffset, openStage } from "../engine/arena-layouts";
import { arenaIds, type ArenaState } from "../engine/arenas";
import { arenaEventSheets } from "./arena-event-fx";
import { isArenaEvent } from "../engine/arena-events";
import { drawDojoRooms, drawDojoExits } from "./arena-room-fx";
import { dojoRoom, dojoRoomProfiles } from "../engine/arena-rooms";
import { drawBenArenaBackground } from "./ben-arena-fx";
import { drawAnteikuBackground } from "./anteiku-fx";
import { drawEniesBreaches } from "./enies-fx";
import { drawUchihaWallDamage } from "./uchiha-fx";
import { drawGodAccess, drawGodBackground } from "./godvalley-fx";
import { prepareNpcMotion } from "./npc-motion";
import benArt from "../data/ben-art.json";
import { alienXScene } from "../engine/ben-alien-x";
import { alienXSuper } from "../engine/ben-omnitrix";
import { alienXBackdrop, alienXCamera, alienXOpenerCamera, alienXVisualPhase, alienXVoices, drawAlienXForces, drawAlienXOpener, drawAlienXRebuild, drawAlienXScreen, drawAlienXSpace } from "./ben-alien-x-fx";
import { portraitSheet, portraitSheets } from "./ben-alien-portraits";
import { benAnimation, benAnimationSets, benFlameAnchor, feedbackHeadAnchor, feedbackStormTips } from "./ben-animations";
import { drawBenAlienFx, drawBenSilhouette } from "./ben-alien-fx";
import { benReformSheets, drawBenAttackFx, drawBenContact, drawBenFields, drawEchoClones, drawStage7Core, drawFeedbackCables, drawFeedbackGrip, drawBenChill, drawSpectralArms, drawHeldBenCar, drawBenGhostGround } from "./ben-combat-fx";
import { benGhostDepth } from "../engine/ben-rework";
import { benAliens, benId, omnitrixCanBrowse, omnitrixHoldTicks } from "../engine/ben-omnitrix";
import { drawOmnitrixFlash, drawOmnitrixHud } from "./ben-omnitrix-hud";
import { drawGokuSpecials, gokuFxSheets } from "./goku-special-fx";
import { gokuInvisible } from "../engine/goku-specials";
import { centipedeConfig, centipedeConversion, centipedeName, centipedeScene } from "../engine/kaneki-centipede";
import { drawCentipedeBackdrop, drawCentipedeWorld } from "./kaneki-centipede-fx";
import { furyScene } from "../engine/goku-fury";
import { drawFury, furyFxSheets } from "./goku-fury-fx";
import { FLOOR, type Match } from "../engine/combat";
import { Animator, metadata, type AnimationData } from "./animator";
import dioAnimations from "../data/dio-animations.json";
import { gokuAnimations } from "./goku-animations";
import { kanekiAnimations } from "./kaneki-presentation";
import { drawKagune } from "./kagune";
import { captureWindow, captureWindup, kanekiTechniqueCaptureTick } from "../engine/kaneki-combat";
import { canResistChain, chainButtons, chainFinisher, chainFinishes, chainNames, chainWindow, directChain, kaguneGrabLimit, resistanceButton, resistanceGoal } from "../engine/kaneki-chain";
import { drawChainEffects } from "./kaneki-chain-effects";
import { kanekiSpecialNames, kanekiSpecialScene, kanekiTechnique } from "../engine/kaneki-specials";
import { sasukeAnimations, sasukeWingedSheets } from "./sasuke-animations";
import { chidoriCamera, drawSasukeContact, drawSasukeProjectiles, drawSasukeTechnique, goryukaHeadSheet, sasukeEffectsSheet } from "./sasuke-special-fx";
import { drawCurseHud, drawSasukeCurseFX } from "./sasuke-curse-fx";
import { kirinConfig, kirinId, kirinScene } from "../engine/sasuke-kirin";
import { drawKirinFlash, drawKirinStorm, drawKirinWorld, kirinEffectsSheets } from "./sasuke-kirin-fx";
import { drawSasukeCut } from "./sasuke-fx";
import { luffyAnimations } from "./luffy-animations";
import { luffyAttackLimbs } from "../engine/luffy-specials";
import { jetId, jetScene } from "../engine/luffy-jet-gigant";
import { drawJetActor, drawJetImpact, drawJetScreen, jetBodyRecoil, jetCamera, jetFxSheets } from "./luffy-jet-fx";
import { luffyGrabLimb } from "../engine/luffy-secondary";
import { paintElastic } from "./elastic";
import { paintLuffyImpacts, paintLuffyTrails } from "./luffy-special-fx";
import worldAnimations from "../data/the-world-animations.json";
import { FighterPresentation } from "./presentation";
import { drawCombatDebug } from "./debug";
import { isSuperMove, poseAt } from "../engine/moves";
import { worldCapsule } from "../engine/geometry";
import type { Rect } from "../engine/types";
import { drawEffects } from "./effects";
import { roadConfig, roadScene } from "../engine/road-roller";
import {
  objectData,
  fxData,
  drawRoadObject,
  drawRoadBackdrop,
  drawRoadEffects,
} from "./road-roller";
import {
  drawKnives,
  drawTimeTint,
  drawTemporalEffects,
} from "./dio-special-fx";
import { HealthBar } from "./hud";
import { DamageTracker } from "../engine/stats";
import { swapPalette, swapGokuPalette, type AlternatePalette } from "./palette";
import type { Fighter } from "../engine/combat";
import { combatPace } from "../engine/pace";
import { xebecId } from "../engine/xebec";
import { xebecAnimations } from "./xebec-animations";
import { drawAstaAntimagic,drawAstaWaves,astaWeaponHidden } from "./asta-antimagic-fx";
import { astaAnimations } from "./asta-animations";
import { yutaAnimations } from "./yuta-animations";
import { johnnyAnimations, gyroAnimations, tuskAnimations,act4SuperAnimations } from './johnny-animations';
import { prepareJohnnySheet } from './johnny-art';
import {slowDancerAnimations,valkyrieAnimations,johnnyBodyYOffset} from './johnny-horse-animations';
import { clipJohnnySpatialBody, drawJohnnyPartner, drawJohnnyShots, drawJohnnyHud, drawJohnnyPortals,drawJohnnyBodySpin } from './johnny-fx';
import { prepareYutaSheet } from "./yuta-art";
import { drawYutaTechniques, yutaTechniqueCamera } from "./yuta-copy-fx";
import { rikaV5Sheets, rikaV5Grid } from "./rika-v5-art";
import { drawYutaEntrance, drawRika } from "./yuta-fx";
import {drawYutaBeam} from './yuta-beam-fx';
import {drawYutaQte,defaultRelayControls,type RelayControls} from "./yuta-qte-ui";
import {yutaRelayCamera,drawYutaRelayCompanion,drawYutaRelayEffects} from "./yuta-relay-cinematic-fx";
import { yutaSceneCamera, drawYutaSceneBackground, drawYutaSceneCompanion, drawYutaSceneEffects, drawYutaSceneScreen, drawYutaCollaboration } from "./yuta-domain-fx";
import { drawYutaSpriteImpacts, prepareYutaEffects } from "./yuta-sprite-fx";
import { drawAstaWeapon,drawAstaSwordHud } from "./asta-weapon";
import { astaDrawPhase } from "./asta-grimoire";
import { kingWill } from "../engine/xebec-specials";
import { drawKingWillArena, drawKingWillHaki, drawKingWillReaction, kingWillFronts } from "./xebec-king-will";
import { drawDomination, drawPandemoniumSky, drawPandemoniumStrike, drawXebecCharge, drawXebecSpecials } from "./xebec-special-fx";
import { drawPandemoniumActsFx, drawPandemoniumActsScreen, drawRocksInterventions, pandemoniumActSheets } from "./xebec-pandemonium-fx";
import { drawGateRupture, drawJusticeGates, drawPandemoniumClose, drawRocksCrew, pandemoniumSheets } from "./xebec-super-cinematic";
import { pandemoniumBeats, pandemoniumConfig, pandemoniumName, pandemoniumScene } from "../engine/xebec-pandemonium";
export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private sprites = new Map<string, HTMLImageElement>();
  private yutaSheets = new Map<string, HTMLCanvasElement>();
  private arenaImages = new Map<string, HTMLImageElement>();
  private presentations = [
    new FighterPresentation(),
    new FighterPresentation(),
  ];
  debug = false;
  paintArena(c: CanvasRenderingContext2D, arena: ArenaState, padding = 0) {
    if (drawBudokaiBackground(c, arena, this.arenaImages)) return;
    if (drawCairoBackground(c, arena, this.arenaImages)) return;
    if (drawGodBackground(c, arena, this.arenaImages)) return;
    if (drawDojoRooms(c, arena, this.arenaImages) || drawBenArenaBackground(c, arena, this.arenaImages, this.sprites) || drawAnteikuBackground(c, arena, this.arenaImages)) return;
    const variant = arena.id === "uchiha" && arena.terrain.some(t => t.kind === "roof") ? arena.uchiha ? "uchiha-structure-ruin" : "uchiha-ruin" : "";
    drawArena(c, arena, this.arenaImages.get(arena.id === "cairo" ? "cairo-scene" : arena.id === "uchiha" && arena.uchiha ? "uchiha-structure" : openStage(arena) ? `${arena.id}-open` : arena.id), padding,
      this.arenaImages.get(variant), this.arenaImages.get(`${arena.id}-lower`), this.arenaImages.get(`${arena.id}-world`));
    drawEniesBreaches(c, arena, this.arenaImages.get("enies-lower"));
    drawUchihaWallDamage(c, arena, this.arenaImages.get("uchiha-structure-ruin"));
  }
  effects = true;
  xebecEffects = true;
  astaEffects = true;
  private readonly prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  cameraShake = true;
  superKey = "R";
  interactionKey = "T";
  partnerKey = "T";
  chainKeys: readonly string[] = ["J", "K", "L"];
  relayControls:RelayControls={...defaultRelayControls};
  inspectionZoom = 1;
  inspectionTarget?: 0 | 1;
  opponentPalette: "cyan" | AlternatePalette = "cyan";
  opponentLabel = "02 / BOT";
  contextLabel = "MELHOR DE 3";
  localSeat: 0 | 1 = 0;
  online = false;
  private healthBars = [new HealthBar(), new HealthBar()];
  private actors: Fighter[] = [];
  private frozenActors = new Set<Fighter>();
  private standAnimations = new Map<Fighter, Animator>();
  private feedback = new DamageTracker();
  private variants = new Map<string, HTMLCanvasElement>();
  private loading: Promise<void>;
  private preparation = 0;
  private fxImage = new Image();
  private readonly pressureStage = document.createElement("canvas");
  constructor(
    public canvas: HTMLCanvasElement,
    spriteBase = `${assetBase}sprites/`,
    previewAnimations: AnimationData[] = [],
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.ctx.imageSmoothingEnabled = false;
    this.fxImage.src = `${spriteBase}fx/samurai-fx.png`;
    const sheets = new Set<string>();
    sheets.add("fx/dio-specials.png");
    sheets.add("asta/arsenal.png");
    rikaV5Sheets.forEach(sheet=>sheets.add(sheet));
    sheets.add("yuta/slashes-v4.png");
    sheets.add("yuta/copied-fx-v4.png");
    sheets.add("yuta/dhruv-v4.png");
    sheets.add("yuta/domain-v5.png");
    sheets.add("yuta/ladder-v5.png");
    astaSuperSheets.forEach(sheet=>sheets.add(sheet));
    sheets.add(sasukeEffectsSheet);
    sheets.add(goryukaHeadSheet);
    for (const sheet of kirinEffectsSheets) sheets.add(sheet);
    for (const sheet of gokuFxSheets) sheets.add(sheet);
    for (const sheet of [...benReformSheets, ...portraitSheets, alienXBackdrop, ...alienXVoices]) sheets.add(sheet);
    for (const sheet of [...furyFxSheets, ...jetFxSheets, ...pandemoniumSheets, ...pandemoniumActSheets]) sheets.add(sheet);
    for (const data of [
      metadata,
      dioAnimations,
      gokuAnimations,
      luffyAnimations,
      sasukeAnimations,
      kanekiAnimations,
      xebecAnimations,
      astaAnimations,
      yutaAnimations,
      johnnyAnimations, gyroAnimations, ...tuskAnimations,act4SuperAnimations, slowDancerAnimations,valkyrieAnimations,
      ...Object.values(entranceAnimationSets),
      ...benAnimationSets,
      ...previewAnimations,
      worldAnimations,
      objectData,
      fxData,
    ] as AnimationData[]) {
      sheets.add(data.sheet);
      for (const clip of Object.values(data.clips))
        for (const sheet of [clip.sheet, clip.player2Sheet])
          if (sheet) sheets.add(sheet);
    }
    const loads: Promise<void>[] = [];
    sheets.add('johnny/spin-fx-v5.png');
    sheets.add('johnny/arsenal-fx-v9.png');
    sheets.add('johnny/nails-canon-v10.png');
    sheets.add('johnny/holes-canon-v10.png');
    for(const name of ['valentine-story','d4c-story','ball-breaker-story','final-lesson-acting','slow-dancer-lesson','final-lesson-landscape'])sheets.add('johnny/'+name+'-v8.png');
    for (const sheet of arenaEventSheets) sheets.add(sheet);
    for (const id of [...arenaIds, "budokai-world", "budokai-snake", "budokai-earth", "godvalley-port", "godvalley-deck", "godvalley-hold", "cairo-scene", "cairo-stardust-street", "cairo-stardust-mansion", "cairo-stardust-viaduct", "uchiha-structure", "uchiha-structure-ruin", "anteiku-interior", "ben-smoothy", "dojo-damaged", "dojo-west", "dojo-veranda", "dojo-garden", "uchiha-ruin", "enies-lower", "godvalley-lower", "undertown-open", "clover-open", "clover-world", "undertown-world"]) {
      const image = new Image();
      loads.push(new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error(`Não foi possível carregar a arena ${id}`));
      }));
      image.src = arenaAssetUrl(`arenas/${id}.png`);
      this.arenaImages.set(id, image);
    }
    for (const sheet of sheets) {
      const image = new Image();
      loads.push(
        new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () =>
            reject(new Error(`Não foi possível carregar ${sheet}`));
        }),
      );
      image.src = withArenaRevision(`${spriteBase}${sheet}`, `sprites/${sheet}`);
      this.sprites.set(sheet, image);
    }
    this.loading = Promise.all(loads).then(() => {});
    // Keep load failures observable by preparePalette without an unhandled
    // rejection in the animation lab, which also loads its own manifest.
    void this.loading.catch(() => {});
  }
  arenaSheet(name: string) { return this.sprites.get(`arenas/events/${name}.png`); }
  johnnyEffectSheet(name:'nails-canon-v10'|'holes-canon-v10'|'spatial-body-v10'|'gyro-spin-v10'|'mounted-aim-v10'|'mounted-act3-v10') { return this.yutaSheets.get('johnny/'+name+'.png'); }
  async preparePalette(palette: "cyan" | AlternatePalette) {
    const generation = ++this.preparation;
    await this.loading;
    if (generation !== this.preparation) return;
    for (const [name, image] of this.sprites) {
      if (name.startsWith('johnny/')) {
        const prepared=prepareJohnnySheet(name,image);
        if(prepared)this.yutaSheets.set(name,prepared);
      }
      if (name.startsWith("yuta/")) {
        if(rikaV5Sheets.includes(name)){const g=rikaV5Grid(name);registerArenaSheet(image,g.columns,g.rows);}
        const prepared = prepareYutaSheet(name, image);
        if (prepared) this.yutaSheets.set(name, prepared);
        if(name==="yuta/ladder-v5.png")prepareYutaEffects(image,2);
        if (name === "yuta/slashes-v4.png") prepareYutaEffects(image);
        if (name === "yuta/copied-fx-v4.png") prepareYutaEffects(image, 3);
        if (name === "yuta/dhruv-v4.png") registerArenaSheet(image, 6, 2);
      }
      if (name.startsWith("arenas/events/assist-") && !name.endsWith("urban.png")) registerArenaSheet(image, 8, 2);
      if (name === "arenas/events/budokai-crowd.png") registerArenaSheet(image, 8, 4);
      if (name === "arenas/events/budokai-announcer.png") registerArenaSheet(image, 8, 2);
      if (name === "arenas/events/budokai-earth-npcs.png") registerArenaSheet(image, 8, 3);
    }
    prepareNpcMotion(this.sprites);
    for (const key of this.variants.keys())
      if (!key.startsWith(`${palette}:`)) this.variants.delete(key);
    for (const [name, image] of this.sprites) {
      if (!name.startsWith("goku/") || this.variants.has(`${palette}:${name}`))
        continue;
      if (generation !== this.preparation) return;
      const tile = document.createElement("canvas");
      tile.width = image.naturalWidth;
      tile.height = image.naturalHeight;
      const g = tile.getContext("2d")!;
      g.imageSmoothingEnabled = false;
      g.drawImage(image, 0, 0);
      const pixels = g.getImageData(0, 0, tile.width, tile.height);
      swapGokuPalette(pixels.data);
      g.putImageData(pixels, 0, 0);
      this.variants.set(`${palette}:${name}`, tile);
      // Also works in paused, tick-stepped inspectors: no presentation-clock
      // timer is required to finish loading a character palette.
      await Promise.resolve();
    }
    if (palette !== "cyan") {
      for (const [name, image] of this.sprites) {
        // Arcade opponents use Samurai palettes. Companion transition atlases
        // are independent and never need these extra full-size canvas copies.
        if (!name.startsWith("samurai/")) continue;
        if (generation !== this.preparation) return;
        if (name.includes("-p2") || this.variants.has(`${palette}:${name}`))
          continue;
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
        swapPalette(pixels.data, palette);
        ctx.putImageData(pixels, 0, 0);
        this.variants.set(`${palette}:${name}`, canvas);
        // Recolour only while loading the next confrontation, with time for
        // the browser to paint between atlases. Nothing allocates in combat.
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
    }
  }
  resetAnimations() {
    this.presentations = [new FighterPresentation(), new FighterPresentation()];
    this.actors = [];
    this.frozenActors.clear();
    this.standAnimations.clear();
    this.feedback.reset();
    this.healthBars.forEach((bar) => bar.reset());
  }
  tick(match: Match, benPreview?: Animator) {
    match.fighters.forEach((f, i) => {
      if (this.actors[i] !== f) {
        this.healthBars[i].reset(f.health / f.data.health);
        this.actors[i] = f;
        this.presentations[i] = new FighterPresentation(
          f.data.id === "dio"
            ? dioAnimations
            : f.data.id === "goku"
              ? gokuAnimations
              : f.data.id === "luffy"
                ? luffyAnimations
                : f.data.id === "sasuke"
                  ? sasukeAnimations
                  : f.data.id === "kaneki" ? kanekiAnimations
                    : f.data.id === benId ? benArt : f.data.id === xebecId ? xebecAnimations : f.asta ? astaAnimations : f.data.id === 'johnny' ? johnnyAnimations : f.data.id === "yuta" ? yutaAnimations : metadata,
        );
        if (f.stand) this.standAnimations.set(f, new Animator(worldAnimations));
      }
      this.healthBars[i].tick(f.health / f.data.health);
      if (
        !match.cinematicActive &&
        match.temporal.isFrozen(i) &&
        this.frozenActors.has(f)
      )
        return;
      if (!match.cinematicActive && match.temporal.isFrozen(i))
        this.frozenActors.add(f);
      else this.frozenActors.delete(f);
      this.presentations[i].tick(f, f.data.id === benId ? benPreview : undefined);
      if (f.stand) {
        const animation = this.standAnimations.get(f)!;
        animation.update(f.stand.s.clip);
        animation.seekTick(f.stand.s.clipTick);
      }
    });
    this.feedback.tick(match);
  }
  draw(match: Match) {
    const road = match.roadRoller,
      scene = road ? roadScene(road) : undefined;
    const fury = match.fury,
      furyStage = fury ? furyScene(fury) : undefined;
    const jet = match.jetGigant,
      jetStage = jet ? jetScene(jet) : undefined;
    const kirin = match.kirin, kirinStage = kirin ? kirinScene(kirin) : undefined;
    const alienX = match.alienX, reality = alienX && alienXScene(alienX);
    const union = match.astaUnion, unionStage = union && astaUnionScene(union);
    const pandemonium = match.pandemonium, abyss = pandemonium && pandemoniumScene(pandemonium);
    const centipede = match.centipede, kakuja = centipede ? centipedeScene(centipede) : undefined;
    const kanekiCapture = match.capture?.kaneki;
    const technique = kanekiTechnique(kanekiCapture?.specialId);
    const grabber = match.capture && match.fighters[match.capture.attacker];
    const captureTick = Math.max(0, (match.capture?.tick ?? 0) - 1);
    const chain = kanekiCapture?.chain;
    const finish = chain?.finish ? chainFinishes[chain.finish] : undefined;
    const captive = match.capture && match.fighters[match.capture.victim];
    const age = chain ? captureTick - chain.since : 0;
    const travel = finish ? Math.max(0, Math.min(1, age / 9, (finish.keys.at(-1)![0] - age) / 9)) : 0;
    const height = grabber && captive ? FLOOR - Math.min(grabber.y, captive.y) : 0;
    const scale = 1 + travel * Math.max(0, .12 - height / 3500);
    const viewWidth = 640 / scale;
    const chainCamera = grabber && captive && travel > 0 ? {
      x: Math.max(viewWidth, Math.min(1280 - viewWidth, (grabber.x + captive.x) / 2)),
      y: 360 - height * .20 * travel, scale, shakeX: 0, shakeY: 0,
    } : undefined;

    const techniqueTick = match.capture && kanekiTechniqueCaptureTick(match.capture);
    const kanekiScene = technique && techniqueTick !== undefined && grabber && kanekiCapture
      ? kanekiSpecialScene(technique.id, techniqueTick, grabber, kanekiCapture, kanekiCapture.direction)
      : undefined;
    const spectral = match.capture?.ben?.moveId.startsWith("ghostPhase_") ? match.capture : undefined;
    const leap = match.fighters.find(f => f.state === "attack" && f.moveId === "colossal_medium" && f.airborne);
    const reveal = spectral ? Math.min(1, spectral.tick / 8, Math.max(0, (38 - spectral.tick) / 9)) : 0;
    const benZoom = 1 + reveal * .24;
    const benView = 640 / benZoom;
    const benPadding = Math.round(reveal * 125);
    const benCamera = spectral && reveal > 0 && grabber && captive ? {
      x: Math.max(benView - benPadding, Math.min(1280 - benView + benPadding, (grabber.x + captive.x) * .5)),
      y: 360 + reveal * 45, scale: benZoom, shakeX: 0, shakeY: 0,
    } : leap ? {
      x: 640, y: 360 - Math.min(50, (FLOOR - leap.y) * .24),
      scale: 1, shakeX: 0, shakeY: 0,
    } : undefined;
    const cosmicCamera = reality && alienX ? (this.effects ? alienXCamera(reality, alienX.tick) : reality.camera) : undefined;
    const openingCamera = this.effects && !match.cinematicActive
      ? match.fighters.map(alienXOpenerCamera).find(camera => camera !== undefined)
      : undefined;
    const xebecEffects = this.effects && this.xebecEffects;
    const conquerors = match.cinematicActive ? [] : match.fighters.flatMap(f => {
      const tail = match.phase === "roundEnd" ? f.domination?.finishingPressure : undefined;
      const tick = tail ? tail.tick + match.frame - tail.frame :
        f.state === "attack" && f.moveId === kingWill ? f.stateFrame : -1;
      return tick >= 0 && tick < 96 ? [{ x: f.x, y: f.y, facing: f.facing, tick }] : [];
    });
    const stagedCamera = johnnySceneCamera(match) ?? yutaRelayCamera(match) ?? yutaSceneCamera(match) ?? unionStage?.camera ?? abyss?.camera ?? cosmicCamera ?? openingCamera ?? kakuja?.camera ?? kirinStage?.camera ?? (jet && jetStage ? jetCamera(jetStage, jet) : furyStage?.camera)
      ?? chainCamera ?? (this.effects ? chidoriCamera(match) ?? benCamera ?? yutaTechniqueCamera(match) : undefined);
    const self = match.fighters[this.localSeat],
      other = match.fighters[1 - this.localSeat];
    this.canvas.dataset.animation =
      this.presentations[this.localSeat].animator.clipName;
    this.canvas.dataset.frame = String(
      this.presentations[this.localSeat].animator.frame(),
    );
    this.canvas.dataset.animationTick = String(
      this.presentations[this.localSeat].animator.elapsedTicks,
    );
    this.canvas.dataset.sheet = this.presentations[this.localSeat].animator.sprite().sheet;
    this.canvas.dataset.rivalSheet = this.presentations[1-this.localSeat].animator.sprite().sheet;
    this.canvas.dataset.physicsState = self.state;
    this.canvas.dataset.rootY = String(self.y);
    Object.assign(this.canvas.dataset,{
      introTick:String(match.intro.tick),introFull:String(match.intro.full),
      introStage:match.phase==="intro"?introStage(match.intro):"none",
      introVotes:match.intro.skipVotes.map(Number).join(","),introSkipped:String(match.intro.skipped),
      introAge0:String(entranceAge(match.intro,0)),introAge1:String(entranceAge(match.intro,1)),
      introSheet0:this.presentations[0].animator.sprite().sheet,introSheet1:this.presentations[1].animator.sprite().sheet,
    });
    this.canvas.dataset.rootX = String(self.x);
    this.canvas.dataset.rivalX = String(other.x);
    this.canvas.dataset.move = self.moveId;
    this.canvas.dataset.phase = self.attackPhase ?? "none";
    this.canvas.dataset.combo = String(other.combo);
    this.canvas.dataset.targetHealth = String(other.health);
    this.canvas.dataset.rikaState = self.yuta?.rika.phase ?? "";
    this.canvas.dataset.rikaCooldown = String(self.yuta?.rika.cooldown ?? "");
    this.canvas.dataset.rikaIntercept = String(self.yuta?.rika.intercept ?? false);
    this.canvas.dataset.collaboration=String(self.yuta?.relay.resource??"");
    this.canvas.dataset.relayPartner=self.yuta?.relay.offer?.partner??"";
    this.canvas.dataset.relayCount=String(self.yuta?.relay.count??"");
    this.canvas.dataset.qtePhase=self.yuta?.relay.qte?.phase??"";
    this.canvas.dataset.qteAction=self.yuta?.relay.qte?.steps[self.yuta.relay.qte.index]?.action??"";
    this.canvas.dataset.qteAge=String(self.yuta?.relay.qte?.age??"");
    this.canvas.dataset.qteButton=self.yuta?.relay.qte?.steps[self.yuta.relay.qte.index]?.button??"";
    this.canvas.dataset.qteDirection=self.yuta?.relay.qte?.steps[self.yuta.relay.qte.index]?.direction??"";
    this.canvas.dataset.qteResult=self.yuta?.relay.qte?.result??"";
    this.canvas.dataset.johnnyScene=johnnyScene(match)?.phase??"";
    this.canvas.dataset.johnnyAssist=self.johnny?.assist.phase??"";
    this.canvas.dataset.johnnyRoute=self.johnny?.combo.route??"";
    this.canvas.dataset.johnnyReload=String(self.johnny?.reload.loaded??"");
    this.canvas.dataset.relayScene=match.yutaRelayScene?.phase??"";
    this.canvas.dataset.relayRoute=match.yutaRelayScene?.route??"";
    this.canvas.dataset.yutaScene=match.yutaScene?.kind??"";
    this.canvas.dataset.yutaSceneTick=String(match.yutaScene?.tick??"");
    this.canvas.dataset.manifestRemaining=String(self.yuta?.manifest.remaining??"");
    this.canvas.dataset.hitstop = String(match.hitstop);
    this.canvas.dataset.arena = match.arena.id;
    this.canvas.dataset.arenaMode = match.arena.mode;
    const assistance=match.arena.assists?.active;
    this.canvas.dataset.assist=assistance?.id??"";
    this.canvas.dataset.assistPhase=assistance?assistBeat(assistance).phase:"";
    this.canvas.dataset.cairoArea=match.arena.cairo?.area??"";
    this.canvas.dataset.cairoTravel=match.arena.cairo?.travel?.to??"";
    this.canvas.dataset.roundsToWin = String(match.roundsToWin);
    this.canvas.dataset.budokaiArea = match.arena.budokai?.area ?? "";
    this.canvas.dataset.budokaiSequence = match.arena.budokai?.sequence?.kind ?? "";
    this.canvas.dataset.arenaLevel = String(match.arena.level);
    this.canvas.dataset.arenaTransition = String(match.arena.transition?.tick ?? "none");
    this.canvas.dataset.arenaStructure = arenaLayouts[match.arena.id].structure;
    this.canvas.dataset.arenaPhase = String(match.arena.phase);
    this.canvas.dataset.arenaHazard = match.arena.hazard?.phase ?? "none";
    this.canvas.dataset.arenaEvent = match.arena.hazard?.kind ?? "none";
    this.canvas.dataset.arenaRoom = match.arena.dojo ? dojoRoom(match.arena) : "";
    this.canvas.dataset.benArea = match.arena.ben?.area ?? "";
    this.canvas.dataset.benLift = String(match.arena.ben?.lift?.tick ?? -1);
    this.canvas.dataset.anteikuArea = match.arena.anteiku?.area ?? "";
    this.canvas.dataset.anteikuTravel = String(match.arena.anteiku?.travel?.tick ?? -1);
    this.canvas.dataset.godArea = match.arena.god?.area ?? "";
    this.canvas.dataset.godTravel = String(match.arena.god?.transition?.tick ?? -1);
    this.canvas.dataset.arenaEventStage = isArenaEvent(match.arena.hazard) ? match.arena.hazard.stage : "none";
    this.canvas.dataset.centipedePhase = kakuja?.phase ?? "";
    this.canvas.dataset.centipedeArmor = String(kakuja?.armor ?? 0);
    this.canvas.dataset.centipedeSource = centipede?.source ?? "";
    this.canvas.dataset.centipedeTick = String(centipede?.tick ?? -1);
    this.canvas.dataset.alienXPhase = reality?.phase ?? "";
    this.canvas.dataset.alienXVisual = alienX && this.effects ? alienXVisualPhase(alienX.tick) : "";
    this.canvas.dataset.astaUnionTick = String(union?.tick ?? -1);
    this.canvas.dataset.astaUnionPhase = unionStage?.phase ?? "";
    this.canvas.dataset.equinoxGap = String(unionStage ? Math.abs(unionStage.attacker.x-unionStage.plane.x) : 0);
    this.canvas.dataset.equinoxReleased = String(unionStage?.plane.released ?? false);
    const cut=union&&unionStage&&union.tick>=unionStage.plane.release?equinoxCut(union):undefined;
    this.canvas.dataset.equinoxWaveX=String(cut?.noseX??-1);
    this.canvas.dataset.equinoxOriginX=String(cut?.origin[0]??-1);
    this.canvas.dataset.astaForm = unionStage?.form ?? (self.state === "attack" && self.moveId === "astaBlackMeteorite" && self.stateFrame < 36 ? "black" : "base");
    this.canvas.dataset.alienXTick = String(alienX?.tick ?? -1);
    this.canvas.dataset.pandemoniumTick = String(pandemonium?.tick ?? -1);
    this.canvas.dataset.pandemoniumPhase = abyss?.phase ?? "";
    this.canvas.dataset.prometheusCel = String(abyss?.prometheus?.cel ?? -1);
    this.canvas.dataset.astaSword = self.asta?.equipped ?? "";
    this.canvas.dataset.astaStage = self.asta?.attackSword ?? "";
    this.canvas.dataset.astaPending = self.asta?.pending?.sword ?? "";
    this.canvas.dataset.astaDrawnWeapons = String(self.asta ? astaWeaponHidden(self)?0:1 : 0);
    const relay=self.asta?.relay;
    this.canvas.dataset.astaRelayPhase=relay?.phase??"";
    this.canvas.dataset.astaRelayButton=relay?.button??"";
    this.canvas.dataset.astaRelayOptions=JSON.stringify(relay?.options??[]);
    this.canvas.dataset.astaRelaySword=relay?.sword??"";
    this.canvas.dataset.astaRelayAction=String(relay?.action??-1);
    this.canvas.dataset.astaRelayWindow=String(!!relay&&relay.phase==="choice"&&self.stateFrame<=relay.windowTo);
    this.canvas.dataset.astaRelayContacts=String(relay?.contacts.length??0);
    this.canvas.dataset.astaGrimoire=astaDrawPhase(self);
    this.canvas.dataset.astaDrawFrom=self.asta?.draw?.from??"";
    this.canvas.dataset.astaDrawTo=self.asta?.draw?.to??"";
    this.canvas.dataset.astaRestorationCooldown=String(Math.max(0,(self.asta?.restorationReadyAt??0)-match.combatFrame));
    this.canvas.dataset.astaRestored=String(self.asta?.causalityResult?.hp??0);
    this.canvas.dataset.astaVolleyShots=String(self.asta?.blackSlashShots??0);
    this.canvas.dataset.astaWaves=JSON.stringify(match.kiProjectiles.filter(p=>p.owner===self.id&&p.move==="astaBlackSlash").map(p=>({id:p.id,cut:p.astaCut??0,x:p.x,y:p.y,state:p.state})));
    this.canvas.dataset.astaCleansed=String(self.asta?.causalityResult?.cleansed.length??0);
    this.canvas.dataset.astaStatuses=String(self.statusEffects?.length??0);
    this.canvas.dataset.astaStates=JSON.stringify(match.fighters.map(f=>f.asta?{sword:f.asta.equipped,relay:f.asta.relay??null,draw:f.asta.draw??null,recentDamage:f.asta.recentDamage,restorationReadyAt:f.asta.restorationReadyAt,result:f.asta.causalityResult??null,statuses:f.statusEffects??[]}:null));
    this.canvas.dataset.astaNeutralized = String(self.asta?.neutralized ?? 0);
    this.canvas.dataset.astaAirDash = String(self.asta?.airDashTicks ?? 0);
    this.canvas.dataset.domination = String(self.domination?.charge ?? "");
    this.canvas.dataset.moveTick = String(self.stateFrame);
    this.canvas.dataset.hakiReaction = other.hakiReaction ?? "";
    this.canvas.dataset.kingWillFronts = String(xebecEffects && conquerors.length
      ? Math.max(...conquerors.map(f => kingWillFronts(f.tick).length)) : 0);
    this.canvas.dataset.xebecCharge = self.domination?.powered
      ? "spending" : self.domination?.charge === 100 ? "full" : "";
    this.canvas.dataset.xebecWaves = match.kiProjectiles.filter(p => p.move.startsWith("xebec") && p.state === "flight")
      .map(p => p.move).join(",");
    this.canvas.dataset.capture = union ? "astaUnion" : abyss ? "pandemonium" : reality ? "alienX" : centipede ? "centipede" : kirin ? "kirin" : jet ? "jetGigant" : fury
      ? "gokuFury"
      : road
        ? "roadRoller"
        : (match.capture?.kind ?? "none");
    this.canvas.dataset.captureRoute = kanekiCapture?.route ?? (kanekiCapture ? (kanekiScene ? technique!.family : "hold") : "");
    this.canvas.dataset.chainKeys = this.chainKeys.join("/");
    this.canvas.dataset.chainPhase = chain?.phase ?? "";
    this.canvas.dataset.chainOrigin = chain?.origin ?? "";
    this.canvas.dataset.chainRemaining = String(chain?.origin === "kaguneGrab" ? Math.max(0, kaguneGrabLimit - (match.frame - chain.started)) : "");
    this.canvas.dataset.chainResistance = String(chain?.resistance ?? "");
    this.canvas.dataset.chainFinish = chain?.finish ?? "";
    this.canvas.dataset.chainHeight = String(chain ? height : 0);
    this.canvas.dataset.knucklePose = String(kanekiScene?.snapPose ?? "");
    this.canvas.dataset.knuckleFrame = String(match.events.find(e => e.kind === "knuckleSnap")?.knuckleFrame ?? "");
    this.canvas.dataset.meter = String(self.meter);
    this.canvas.dataset.playerHealth = String(self.health);
    this.canvas.dataset.p1Health = String(match.fighters[0].health);
    this.canvas.dataset.p1Curse = match.fighters[0].sasukeCurse?.phase ?? "ready";
    this.canvas.dataset.p2Curse = match.fighters[1].sasukeCurse?.phase ?? "ready";
    this.canvas.dataset.p2Health = String(match.fighters[1].health);
    this.canvas.dataset.localSeat = String(this.localSeat);
    this.canvas.dataset.matchPhase = match.phase;
    this.canvas.dataset.round = String(match.round);
    this.canvas.dataset.playerX = String(self.x);
    this.canvas.dataset.targetX = String(other.x);
    this.canvas.dataset.targetState = other.state;
    this.canvas.dataset.targetAnimation =
      this.presentations[1 - this.localSeat].animator.clipName;
    this.canvas.dataset.targetFrame = String(
      this.presentations[1 - this.localSeat].animator.frame(),
    );
    this.canvas.dataset.palette = this.opponentPalette;
    this.canvas.dataset.healthBar = String(
      this.healthBars[this.localSeat].value,
    );
    this.canvas.dataset.damageTrail = String(
      this.healthBars[this.localSeat].trail,
    );
    this.canvas.dataset.inputDirection = String(self.input.direction);
    this.canvas.dataset.inputDown = String(self.input.down);
    Object.assign(this.canvas.dataset, {
      character: self.data.id,
      vx: String(self.vx),
      vy: String(self.vy),
      companionX: self.stand ? String(self.stand.transform.x) : "",
      companionY: self.stand ? String(self.stand.transform.y) : "",
      companionDepth: self.stand ? String(self.stand.transform.depth) : "",
      companionClip: self.stand?.s.clip ?? "",
    });
    this.canvas.dataset.companionFrame = String(
      this.standAnimations.get(self)?.frame() ?? 0,
    );
    Object.assign(this.canvas.dataset, {
      temporalOwner: String(match.temporal.s.owner),
      timeRemaining: String(match.temporal.s.remaining),
      timeUses: String(match.temporal.s.ledger[self.id].uses),
      timeCooldown: String(match.temporal.s.ledger[self.id].cooldown),
      temporalDamage: String(match.temporal.s.damage),
      temporalHits: String(match.temporal.s.hits),
      kiProjectiles: String(
        match.kiProjectiles.filter((p) => p.state === "flight").length,
      ),
      kiImpacts: String(
        match.kiProjectiles.filter((p) => p.state === "impact").length,
      ),
      beams: String(match.beams.filter((b) => b.state === "active").length),
      beamHits: String(match.beams.reduce((s, b) => s + b.hitIds.length, 0)),
      invisible: String(gokuInvisible(self)),
      teleportLock: String(self.gokuTeleportLock),
      airTeleportsUsed: String(self.gokuAirTeleportsUsed),
      airTeleportAvailable: String(
        self.data.id === "goku" &&
          self.gokuAirTeleportsUsed <
            combatPace.airTeleport.maximumPerJumpOrCombo,
      ),
      hitConfirmed: String(self.hitConfirmed),
      comboAirHits: String(other.comboAirHits),
      projectiles: String(match.projectiles.length),
      playerFrozen: String(match.temporal.isFrozen(self.id)),
      roadTick: String(road?.tick ?? -1),
      roadPhase: scene?.phase ?? "none",
      rollerX: String(scene?.object.x ?? 0),
      rollerY: String(scene?.object.y ?? 0),
      rollerVisible: String(scene?.object.visible ?? false),
      kirinTick: String(kirin?.tick ?? -1),
      kirinPhase: kirinStage?.phase ?? "none",
      kirinDragon: String(kirinStage?.dragon.visible ?? false),
      kirinCursed: String(kirin?.cursed ?? false),
      kirinVariant: kirin ? (kirin.cursed ? "black" : "blue") : "none",
      sasukeStormLevel: String(match.sasukeStormUntil > match.combatFrame ? match.sasukeStormLevel : 0),
      jetTick: String(jet?.tick ?? -1),
      jetPhase: jetStage?.phase ?? "none",
      jetCel: jetStage?.cel ?? "none",
      jetFist: String(jetStage?.limbs.find(limb => limb.giant !== undefined)?.giant ?? -1),
      jetHold: String(jet?.hold ?? 0),
      furyTick: String(fury?.tick ?? -1),
      furyPhase: furyStage?.phase ?? "none",
      furyHidden: String(furyStage?.attacker.hidden ?? false),
      transformed: String(
        (self.data.id === "goku" &&
          self.state === "cinematic" &&
          !!fury &&
          fury.tick < 425) ||
          (self.moveId === "ssj1_fury" &&
            self.stateFrame >= 73 &&
            self.stateFrame < 153),
      ),
      cameraZoom: String(
        stagedCamera?.scale ?? scene?.camera.scale ?? (match.arena.budokai?.area === "tournament" && this.inspectionZoom <= 1 ? tournamentWideScale : this.inspectionZoom),
      ),
      cameraShake: String(
        stagedCamera?.shakeX ?? scene?.camera.shakeX ?? 0,
      ),
    });
    const c = this.ctx;
    const heavy = match.events.find(
      (e) =>
        !e.blocked &&
        e.strength === 3 &&
        (e.total ?? 16) - e.life < combatPace.feedback.heavyShakeTicks,
    );
    const ordinaryShake =
      this.cameraShake && !match.cinematicActive && heavy
        ? (match.frame % 2 ? 1 : -1) * combatPace.feedback.heavyShakePixels
        : 0;
    const arenaImpact = isArenaEvent(match.arena.hazard) && match.arena.hazard.stage === "impact";
    const environmentalShake = this.cameraShake && arenaImpact && !match.cinematicActive && !match.temporal.active ? Math.sin(match.arena.hazard!.ticks * 1.9) * 2 : 0;
    this.canvas.dataset.impactShake = String(this.effects ? ordinaryShake : 0);
    c.imageSmoothingEnabled = false;
    if (this.inspectionZoom > 1 || match.cinematicActive || stagedCamera) {
      c.fillStyle = "#101b2b";
      c.fillRect(0, 0, 1280, 720);
    }
    c.save();
    if (this.effects && (ordinaryShake || environmentalShake)) c.translate(ordinaryShake + environmentalShake, 0);
    if (match.arena.transition) {
      const progress = descentProgress(match.arena);
      const shake = this.cameraShake && match.arena.transition.tick > 65 ? (match.frame % 2 ? 3 : -3) : 0;
      c.translate(shake, -Math.round(progress * lowerLevelOffset));
    } else if (stagedCamera) {
      const cam = stagedCamera;
      c.translate(640 + (this.cameraShake ? cam.shakeX : 0), 360 + (this.cameraShake ? cam.shakeY : 0));
      c.scale(cam.scale, cam.scale);
      if (cosmicCamera) c.rotate(cosmicCamera.angle);
      c.translate(-Math.round(cam.x), -Math.round(cam.y));
    } else if (scene) {
      const cam = scene.camera;
      c.translate(640 + (this.cameraShake ? cam.shakeX : 0), cam.anchorY + (this.cameraShake ? cam.shakeY : 0));
      c.scale(cam.scale, cam.scale);
      c.translate(-Math.round(cam.x), -Math.round(cam.y));
    } else if (
      this.inspectionZoom > 1 &&
      (!match.capture || !!match.capture.kaneki ||
        (match.capture.kind === "grab" &&
          (self.data.id === "goku" || self.data.id === "luffy")))
    ) {
      const z = Math.max(1, this.inspectionZoom / Math.max(self.benScale, other.benScale)),
        focus =
          this.inspectionTarget === undefined
            ? undefined
            : match.fighters[this.inspectionTarget],
        cx = Math.round(focus?.x ?? (self.x + other.x) / 2),
        cy = Math.round(
          Math.min(
            FLOOR,
            (focus?.y ?? Math.min(self.y, other.y)) - 185 + 480 / z,
          ),
        );
      c.translate(640, FLOOR);
      c.scale(z, z);
      c.translate(-cx, -cy);
    } else if (match.arena.budokai?.sequence) {
      const sequence=match.arena.budokai.sequence, p=sequence.tick/sequence.duration,
        base=sequence.kind==="departure" ? tournamentWideScale+(1-tournamentWideScale)*p : sequence.kind==="return" ? 1-(1-tournamentWideScale)*p : 1,
        zoom=base*(1-.16*Math.sin(Math.PI*p));
      c.translate(640,360);c.scale(zoom,zoom);c.translate(-640,-360);
    } else if (match.arena.budokai?.area === "tournament" && !match.cinematicActive && !match.capture) {
      const top = Math.min(self.y, other.y) - 170, bottom = Math.max(FLOOR, self.y, other.y);
      const scale = Math.min(tournamentWideScale, 640 / (bottom - top + 60));
      const cy = top < -150 || bottom > 900 ? (top + bottom) / 2 : 360;
      c.translate(640,360); c.scale(scale,scale); c.translate(-640,-cy);
    } else if (!match.cinematicActive && !match.capture) {
      // Fit both feet and heads during high launches/platform play, without changing simulation.
      const top = Math.min(self.y, other.y) - 170, bottom = Math.max(FLOOR, self.y, other.y);
      if (top < 145 || bottom > FLOOR + 20 || match.arena.id === "clover") {
        const scale = Math.max(.38, Math.min(match.arena.id === "clover" ? .82 : 1, 440 / (bottom - top)));
        c.translate(640, 580); c.scale(scale, scale); c.translate(-640, -bottom);
      }
    }
    const arenaImage = this.arenaImages.get(match.arena.dojo ? dojoRoomProfiles[dojoRoom(match.arena)].image : openStage(match.arena) ? `${match.arena.id}-open` : match.arena.id);
    this.paintArena(c, match.arena, benPadding);
    drawArenaLife(c, match.arena, match, arenaImage, this.sprites);
    drawDojoExits(c, match.arena, match, this.sprites);
    drawGodAccess(c, match.arena, match, this.interactionKey);
    drawCairoAccess(c, match, this.interactionKey);
    if (xebecEffects && conquerors.length)
      drawKingWillArena(c, conquerors, this.pressureStage, this.prefersReducedMotion.matches);
    if (union) {
      if(this.effects && this.astaEffects) drawAstaUnionBackdrop(c,union);
      drawLiebeManifestation(c,union,this.sprites);
    }
    if (pandemonium && abyss) {
      if (abyss.justiceTick === undefined) {
        if (xebecEffects) drawPandemoniumSky(c, pandemonium.tick, abyss);
        drawRocksInterventions(c, pandemonium.tick, abyss, this.sprites, xebecEffects);
      } else if (this.effects) {
        drawJusticeGates(c, abyss.justiceTick, abyss, this.sprites);
        drawRocksCrew(c, abyss.justiceTick, pandemonium.facing, abyss, this.sprites);
      }
    }
    if (reality && alienX && this.effects) {
      drawAlienXSpace(c, reality, alienX.tick, this.sprites.get(alienXBackdrop));
      drawAlienXRebuild(c, reality, alienX.tick, () => this.paintArena(c, match.arena));
    }
    const nightmare = spectral || match.fighters.some(f => f.state === "attack" && f.move?.ben?.nightmare && benGhostDepth(f) > 30);
    if (this.effects && nightmare) {
      const haze = c.createLinearGradient(0, 230, 0, 582);
      haze.addColorStop(0, "#25133700");
      haze.addColorStop(1, "#70548a39");
      c.fillStyle = haze;
      c.fillRect(-benPadding, 230, 1280 + 2 * benPadding, 352);
    }
    if (kakuja && this.effects) drawCentipedeBackdrop(c, kakuja);
    if (this.effects && (kirinStage || !match.cinematicActive)) drawKirinStorm(c, match, this.sprites, kirinStage);
    if (!match.cinematicActive) drawTimeTint(c, match);
    if (road) drawRoadBackdrop(c, this.sprites, road);
    if (this.effects) drawFury(c, match, this.sprites, "behind");
    drawYutaSceneBackground(c,match,this.sprites);
    drawYutaSceneCompanion(c,match,this.sprites);
    drawYutaRelayCompanion(c,match,this.sprites);
    drawJohnnyLessonBackground(c,match,this.sprites);
    drawJohnnySceneCompanions(c,match,this.yutaSheets);
    if (match.capture?.kind === "ultimate") {
      c.fillStyle = "#06091388";
      c.fillRect(0, 140, 1280, 460);
    }
    c.save();
    if (match.capture?.kind === "ultimate") {
      const center = (match.fighters[0].x + match.fighters[1].x) / 2;
      // An integer close-up keeps the cinematic's source pixels crisp.
      c.translate(640, 390);
      c.scale(2, 2);
      c.translate(-Math.round(center), -(FLOOR - 70));
    }
    const drawStand = (f: Fighter) => {
      if (!f.stand) return;
      if (entranceHidden(match,f.id))return;
      if (match.phase === "intro" && f.state==="entrance" && f.data.lifecycle && f.stateFrame < 64)
        return;
      const victimStand = road && f.id === road.victim;
      const opacity =
        jet && f.id === jet.victim ? Math.max(0, 1 - jet.tick / 12) :
        fury && f.id === fury.victim
          ? Math.max(0, 1 - fury.tick / 12)
          : victimStand
            ? Math.max(
                0,
                road.tick < 12
                  ? 1 - road.tick / 12
                  : (road.tick - roadConfig.phases.finish) / 14,
              )
            : 1;
      if (opacity <= 0) return;
      const animation = this.standAnimations.get(f);
      if (!animation) return;
      const sprite = animation.sprite(),
        image = this.sprites.get(sprite.sheet),
        t = f.stand.transform;
      if (image?.complete && image.naturalWidth) {
        c.save();
        c.globalAlpha = opacity;
        c.translate(t.x, t.y);
        c.scale(t.facing, 1);
        if (f.id === 1) c.filter = "hue-rotate(145deg)";
        c.drawImage(
          image,
          sprite.x,
          sprite.y,
          sprite.width,
          sprite.height,
          -sprite.pivot.x,
          -sprite.pivot.y,
          sprite.width,
          sprite.height,
        );
        c.restore();
      }
      if (this.debug) {
        c.strokeStyle = "#bba4e7";
        c.setLineDash([3, 3]);
        c.beginPath();
        c.moveTo(f.x, f.y);
        c.lineTo(t.x, t.y);
        c.stroke();
        c.setLineDash([]);
        c.fillStyle = "#bba4e7";
        c.fillRect(t.x - 2, t.y - 2, 4, 4);
        drawCombatDebug(c, [], f.stand.hitboxes(f));
      }
    };
    for (const f of match.fighters)
      if (f.stand?.transform.depth === 0) drawStand(f);
    drawYutaBeam(c, match, this.sprites);
    if (!match.cinematicActive) drawEchoClones(c, match, this.sprites, this.debug, this.effects);
    // Keep the held opponent readable between the two converging shells.
    const centipedeWrap = kakuja?.phase === "capture" || kakuja?.phase === "descent";
    const order = pandemonium ? [pandemonium.victim, pandemonium.attacker] : centipede ? (centipedeWrap ? [centipede.attacker, centipede.victim] : [centipede.victim, centipede.attacker]) : jet ? [jet.victim, jet.attacker] : fury
      ? [fury.victim, fury.attacker]
      : road
        ? [road.victim, road.attacker]
        : [0, 1];
    order.forEach((i) => {
      const f = match.fighters[i];
      const lesson=johnnyScene(match);
      if(lesson && i===lesson.victim && lesson.story.memory && lesson.phase!=="release")return;
      if(entranceHidden(match,i))return;
      if (gokuInvisible(f)) return;
      if (fury && i === fury.attacker && furyStage?.attacker.hidden) return;
      if (road && i === road.attacker)
        drawRoadObject(c, this.sprites, road, this.debug);
      if ((!reality || reality.showSpace < .6) && Number.isFinite(f.groundY)) {
        c.fillStyle = "#0005";
        c.beginPath();
        c.ellipse(f.x, (match.arena.transition ? f.y : f.groundY) + 5, 55, 12, 0, 0, 7);
        c.fill();
      }
      const kagunes = this.presentations[i].kagunes(f);
      drawEntranceBehind(c,f,this.effects);
      drawYutaEntrance(c, f, this.sprites);
      if(f.johnny && !match.cinematicActive) { drawJohnnyPartner(c,f,this.yutaSheets); drawJohnnyShots(c,f,this.yutaSheets); drawJohnnyPortals(c,f,this.yutaSheets); }
      if (!match.cinematicActive) drawRika(c, f, this.sprites);
      const kakujaActor = centipede?.attacker === i;
      for (const pose of kagunes)
        if (pose.layer === "behind" || kakujaActor) drawKagune(c, pose, f.facing as 1 | -1);
      c.save();
      if(f.johnny) clipJohnnySpatialBody(c,f);
      c.translate(this.presentations[i].renderRootX(f), Math.round(f.y + johnnyBodyYOffset(f)));
      const sprite = this.presentations[i].animator.sprite();
      c.scale(f.facing * sprite.scale, sprite.scale);
      const ghostDepth = benGhostDepth(f);
      if (this.effects && ghostDepth) drawBenGhostGround(c, f, match.frame);
      if (i === 1 && !kakujaActor && !sprite.player2Sheet && f.data.id !== benId && f.data.id !== "goku" && f.data.id !== xebecId && f.data.id !== "yuta" && f.data.id !== 'johnny' && !f.asta && !sasukeWingedSheets.has(sprite.sheet))
        c.filter = "hue-rotate(145deg)";
      if(match.arena.budokai?.area === "snake" || match.arena.budokai?.sequence?.kind === "departure" && match.arena.budokai.sequence.tick > 55) c.globalAlpha *= .86;
      const original = this.yutaSheets.get(sprite.sheet) ?? this.sprites.get(
        i === 1 ? (sprite.player2Sheet ?? sprite.sheet) : sprite.sheet,
      );
      const image =
        i === 1 && !kakujaActor && f.data.id !== benId && !f.asta && !sasukeWingedSheets.has(sprite.sheet) && (this.opponentPalette !== "cyan" || f.data.id === "goku")
          ? (this.variants.get(`${this.opponentPalette}:${sprite.sheet}`) ??
            original)
          : original;
      const jetActor = jet?.attacker === i ? jetStage : undefined;
      const jetShift = jet && jetActor ? jetBodyRecoil(jetActor, jet) : 0;
      drawJetActor(c, this.sprites, f, jetActor, true, this.effects, jetShift);
      const limbs = luffyAttackLimbs(f);
      if (this.effects && limbs.length && f.move)
        paintLuffyTrails(c, limbs, f.stateFrame, f.move);
      if(f.asta && this.effects && this.astaEffects) drawAstaUnionLocal(c,f,this.presentations[i].animator,"behind",image);
      // Causality flows behind the body and weapon so its dark volume never hides Asta's face or hands.
      if(f.asta && this.effects && this.astaEffects && f.moveId==="astaCausalityBreak")
        drawAstaAntimagic(c,f,match.frame);
      const luffyImpact = limbs.length
        ? match.events.filter(e => e.luffy?.actor === i && e.luffy.move === f.moveId).at(-1)
        : undefined;
      const recoil = luffyImpact ? Math.max(0, 1 - ((luffyImpact.total ?? 16) - luffyImpact.life) / 6) : 0;
      const rootShift = -Math.round((luffyImpact?.strength === 3 ? 3 : 2) * recoil);
      const finish = { rootShift, recoil };
      for (const limb of limbs) if (limb.rear) paintElastic(c, limb, limb, undefined, finish);
      if (
        image &&
        (image instanceof HTMLCanvasElement ||
          (image.complete && image.naturalWidth))
      ) {
        if (
          this.effects &&
          !match.cinematicActive &&
          combatPace.feedback.dashTrails &&
          (f.state === "dash" || f.airChaseTicks > 0 || f.move?.special === "rinkakuRush" || f.asta && f.state==="attack" && !!f.move?.drive) &&
          Math.abs(f.vx) > 5
        ) {
          for (const back of [2, 1]) {
            c.globalAlpha = back === 2 ? 0.08 : 0.16;
            c.drawImage(
              image,
              sprite.x,
              sprite.y,
              sprite.width,
              sprite.height,
              -sprite.pivot.x -
                Math.round((back * f.vx * f.facing * 1.2) / sprite.scale),
              -sprite.pivot.y,
              sprite.width,
              sprite.height,
            );
          }
          c.globalAlpha = 1;
        }
        c.save();
        if (f.benPhase) c.globalAlpha = f.benPhase.physicalOnly ? .74 : .46;
        if (ghostDepth) {
          c.beginPath();
          c.rect(-390, -400, 780, 400);
          c.clip();
        }
        if (match.capture?.attacker === i && match.capture.ben?.moveId.startsWith("spectralArms_")) {
          const hunt = match.capture;
          const swap = hunt.ben!.moveId.endsWith("medium") ? 24 : 18;
          if (Math.abs(hunt.tick - swap) < 3) c.globalAlpha = Math.abs(hunt.tick - swap) * .27;
        }
        c.drawImage(
          image,
          sprite.x,
          sprite.y,
          sprite.width,
          sprite.height,
          -sprite.pivot.x + rootShift + jetShift,
          -sprite.pivot.y + ghostDepth,
          sprite.width,
          sprite.height,
        );
        drawJohnnyBodySpin(c,f,image,sprite,rootShift+jetShift,ghostDepth);
        c.restore();
      }
      c.globalAlpha = 1;
      if(f.asta && this.effects && this.astaEffects) drawAstaUnionLocal(c,f,this.presentations[i].animator);
      if(f.asta && image && !drawAstaEntrance(c,f,this.presentations[i].animator,this.sprites.get("asta/arsenal.png"),image))
        drawAstaWeapon(c,f,this.presentations[i].animator,this.sprites.get("asta/arsenal.png")!,image);
      drawEntranceFront(c,f,this.effects);
      if(f.asta && this.effects && this.astaEffects && f.moveId!=="astaCausalityBreak") drawAstaAntimagic(c,f,match.frame);
      drawSpectralArms(c, f, match);
      if (f.omnitrix?.active === "feedback") {
        const animator = this.presentations[i].animator;
        const anchor = feedbackHeadAnchor(sprite.sheet, animator.frame());
        drawFeedbackCables(c, f, match.frame, anchor, this.effects);
        drawFeedbackGrip(c, f, match, anchor, this.effects);
      }
      if (this.effects && f.omnitrix) {
        const frame = this.presentations[i].animator.frame();
        drawBenAlienFx(c, f, match.frame, benFlameAnchor(sprite.sheet, frame));
        drawBenAttackFx(c, f, match.frame, feedbackStormTips(sprite.sheet, frame));
        drawStage7Core(c, f, frame, match.frame);
        drawHeldBenCar(c, f, this.sprites);
        if (f.omnitrix.transition) {
          const transition = f.omnitrix.transition;
          const next = benAnimation(transition.to);
          const target = this.sprites.get(next.sheet);
          if (target) drawBenSilhouette(c, target, next, transition.ticks);
          const wrist = sprite.sheet === benArt.sheet ? benArt.watch[frame] : undefined;
          drawOmnitrixFlash(c, transition.ticks, wrist);
        }
      }
      for (const limb of limbs) if (!limb.rear) paintElastic(c, limb, limb, undefined, finish);
      const grip = luffyGrabLimb(f);
      if (grip) paintElastic(c, grip, grip);
      drawJetActor(c, this.sprites, f, jetActor, false, this.effects, jetShift);
      if (this.effects && f.data.id === "sasuke") {
        drawSasukeCut(c, f);
        drawSasukeTechnique(c, f);
        drawSasukeCurseFX(c, f);
      }
      c.restore();
      if(f.johnny && !match.cinematicActive) drawJohnnyPortals(c,f,this.yutaSheets,true);
      if (xebecEffects && f.domination && !pandemonium)
        drawXebecCharge(c, f, match.frame, sprite.sheet, this.presentations[i].animator.frame());
      if (!kakujaActor)
        for (const pose of kagunes) if (pose.layer === "front") drawKagune(c, pose, f.facing as 1 | -1);
      if (this.debug) {
        c.fillStyle = "#e7c56e";
        c.fillRect(Math.round(f.x) - 2, Math.round(f.y) - 2, 4, 4);
        const pose =
          f.state === "attack" && f.move
            ? poseAt(f.move, f.stateFrame)
            : undefined;
        if (!match.cinematicActive)
          drawCombatDebug(
            c,
            f.hurtboxes(),
            f.attackShapes(),
            f.pushbox(),
            pose?.blade
              ? worldCapsule(pose.blade, f.x, f.y, f.facing)
              : undefined,
          );
      }
    });
    for (const f of match.fighters)
      if (f.stand && f.stand.transform.depth > 0) drawStand(f);
    if (!match.cinematicActive)
      drawKnives(c, match, this.sprites.get("fx/dio-specials.png"), this.debug);
    if (xebecEffects && !match.cinematicActive) {
      for (const fighter of conquerors) drawKingWillHaki(c, fighter, this.prefersReducedMotion.matches);
      for (const fighter of match.fighters) if (fighter.hakiReaction) drawKingWillReaction(c, fighter);
    }
    if (!match.cinematicActive) {
      drawYutaTechniques(c, match, this.effects, { slashes: this.sprites.get("yuta/slashes-v4.png"), copied: this.sprites.get("yuta/copied-fx-v4.png"), shikigami: this.sprites.get("yuta/dhruv-v4.png"), bodies: this.sprites.get("yuta/copied-body-v4.png") });
      drawAstaWaves(c,match,this.effects && this.astaEffects);
      drawGokuSpecials(c, match, this.sprites, this.debug);
      if (this.effects) for (const f of match.fighters) drawAlienXOpener(c, f);
      drawSasukeProjectiles(c, match, this.sprites, this.debug);
      drawXebecSpecials(c, match, xebecEffects, this.debug, this.prefersReducedMotion.matches);
      if (this.effects || this.debug) drawBenFields(c, match, this.debug, this.sprites);
    }
    if (this.effects && !fury && !jet && !kirin && !reality && !abyss) {
      drawEffects(c, match.events, this.fxImage);
      drawYutaSpriteImpacts(c, match, this.sprites.get("yuta/slashes-v4.png"));
      drawBenContact(c, match);
      for (const fighter of match.fighters) drawBenChill(c, fighter);
      paintLuffyImpacts(c, match.events);
      drawSasukeContact(c, match, this.sprites);
      drawChainEffects(c, match.events, grabber, chain?.finish, age);
    }
    if (this.effects && !match.cinematicActive)
      drawTemporalEffects(c, match, this.sprites.get("fx/dio-specials.png"));
    if (this.effects) drawCentipedeWorld(c, match, centipede, kakuja);
    if (this.effects && kirin && kirinStage) drawKirinWorld(c, kirin, kirinStage, this.sprites);
    if (this.effects && jet && jetStage) drawJetImpact(c, this.sprites, jetStage, jet.tick, jet.hold);
    if (this.effects && road) drawRoadEffects(c, this.sprites, road);
    if (this.effects) drawFury(c, match, this.sprites, "front");
    if (union && this.effects && this.astaEffects) drawAstaUnionImpact(c,union);
    if(!match.yutaScene)drawBudokaiWorldFx(c, match, this.sprites);
    drawYutaSceneEffects(c,match,this.sprites);
    drawYutaRelayEffects(c,match,this.sprites);
    drawYutaQte(c,match,this.relayControls);
    drawJohnnySceneEffects(c,match,this.yutaSheets);
    if (this.effects && !match.yutaScene) drawAssistEffects(c, match);
    if (reality && alienX && this.effects) drawAlienXForces(c, reality, alienX.tick);
    if (pandemonium && abyss && this.effects) {
      if (abyss.justiceTick === undefined) {
        if (xebecEffects) drawPandemoniumActsFx(c, pandemonium, abyss);
      } else {
        drawPandemoniumStrike(c, { ...pandemonium, tick: abyss.justiceTick }, abyss);
        drawGateRupture(c, abyss.justiceTick, abyss);
      }
    }
    c.restore();
    c.restore();
    if (jet && this.effects) drawJetScreen(c, jet);
    drawYutaSceneScreen(c,match);
    drawJohnnySuperLabel(c,match);
    if (kirin && this.effects) drawKirinFlash(c, kirin);
    if (kanekiScene?.flash && this.effects) {
      c.fillStyle = `rgba(238,75,108,${kanekiScene.flash})`;
      c.fillRect(0, 0, 1280, 720);
    }
    if (reality && alienX && this.effects) {
      drawAlienXScreen(c, reality, alienX.tick, this.sprites.get(portraitSheet("alienX")),
        alienXVoices.map(sheet => this.sprites.get(sheet)));
    }
    if (pandemonium && abyss && this.effects) {
      if (abyss.justiceTick === undefined) {
        if (xebecEffects) drawPandemoniumActsScreen(c, pandemonium);
      } else drawPandemoniumClose(c, abyss.justiceTick, this.sprites);
      const age = Math.min(...pandemoniumConfig.hits.filter(hit => hit.tick <= pandemonium.tick)
        .map(hit => pandemonium.tick - hit.tick));
      if (age >= 0 && age < 8 && (xebecEffects || abyss.justiceTick !== undefined)) {
        const intensity = abyss.justiceTick === undefined ? .18 : .35;
        c.fillStyle = `rgba(255,215,182,${intensity * (1 - age / 8)})`;
        c.fillRect(0, 0, 1280, 720);
      }
    }

    if(union && this.effects && this.astaEffects) drawAstaUnionScreen(c,union);
    c.save();
    if(match.phase==="intro" && match.intro.full)
      c.globalAlpha=Math.max(0,Math.min(1,(match.intro.tick-match.intro.presentationEnd+18)/18));
    drawBudokaiCutscene(c, match, this.arenaImages, this.sprites);
    if (!match.arena.budokai?.sequence) this.hud(match);
    c.restore();
    if(!match.arena.budokai?.sequence)drawEntranceTitles(c,match,this.localSeat);
    if (pandemonium && xebecEffects && pandemonium.tick >= pandemoniumBeats.cut &&
        pandemonium.tick < pandemoniumBeats.cut + 24) {
      c.save(); c.font = "bold 23px monospace"; c.textAlign = "center"; c.fillStyle = "#ffb6b0";
      c.fillText(pandemoniumName, 640, 168); c.restore();
    }
    if (alienX && alienX.tick < 73) {
      c.save();
      c.font = "bold 22px monospace";
      c.textAlign = "center";
      c.fillStyle = "#d8ffce";
      c.fillText(alienXSuper.name.toUpperCase(), 640, 179);
      c.restore();
    }
    if (match.fighters.some(f => f.state === "attack" && f.stateFrame < 9 && isSuperMove(f.move))) {
      c.save(); c.textAlign = "center"; c.font = "bold 14px monospace"; c.fillStyle = "#ffd694";
      c.fillText("SUPER!", 640, 149); c.restore();
    }
    if ((kirin && kirin.tick < kirinConfig.phases.storm) || match.fighters.some(f => f.moveId === kirinId && f.stateFrame < 11)) {
      c.save(); c.font = "bold 29px monospace"; c.textAlign = "center"; c.fillStyle = "#c6edff";
      c.fillText("K I R I N", 640, 178); c.restore();
    }
    if (centipede && centipede.tick < 64) {
      c.save(); c.font = "bold 23px monospace"; c.textAlign = "center"; c.fillStyle = "#ffb3ad";
      c.fillText(centipedeName, 640, 177); c.restore();
    }
    if (self.moveId === "ssj1_fury" && self.stateFrame < 28) {
      c.fillStyle = "#ffe780";
      c.font = "bold 24px monospace";
      c.textAlign = "center";
      c.fillText("SUPER SAIYAJIN 1 · FÚRIA SAIYAJIN", 640, 179);
      c.textAlign = "left";
    }
    if (match.fighters.some(f => f.moveId === jetId && f.stateFrame < 28) || (jet && jet.tick < 12)) {
      c.font = "bold 24px monospace";
      c.textAlign = "center";
      c.fillStyle = "#ffd086";
      c.fillText("GOMU GOMU NO JET GIGANT", 640, 179);
      c.textAlign = "left";
    }
    if (road && road.tick < 22) {
      c.font = "bold 24px monospace";
      c.textAlign = "center";
      c.fillStyle = "#f4ca68";
      c.fillText("ROAD ROLLER", 640, 179);
      c.textAlign = "left";
    }
    if (this.debug) {
      c.font = "12px monospace";
      c.fillStyle = "#d6e8e7";
      match.fighters.forEach((f, i) =>
        c.fillText(
          `${i === 0 ? "P1" : "P2"}: ${f.moveId || f.state} · ${f.attackPhase ?? "—"} · tick ${f.stateFrame}`,
          i === 0 ? 50 : 820,
          284,
        ),
      );
    }
    for (let i = 0; i < 2; i++) {
      const stats = this.feedback.fighters[i];
      if (stats.visible <= 0 || stats.comboHits < 2) continue;
      c.save();
      c.globalAlpha = Math.min(1, stats.visible / 18);
      c.fillStyle = i === 0 ? "#ffce8c" : "#9be5ef";
      c.font = "italic bold 30px monospace";
      const x = i === 0 ? 55 : 1000;
      const y = match.fighters[i].asta ? 267 : match.fighters[i].omnitrix ? 251 : 225;
      c.fillText(`${stats.comboHits} HITS`, x, y);
      c.font = "14px monospace";
      c.fillText(`${stats.comboDamage} DANO`, x, y + 24);
      c.restore();
    }
    if (match.capture?.kind === "ultimate") {
      c.textAlign = "center";
      c.font = "italic bold 30px sans-serif";
      c.fillStyle = "#ffe4c2";
      c.fillText("MIL CORTES", 640, 185);
      c.textAlign = "left";
    }
    if (match.message && !match.arena.budokai?.sequence) {
      c.fillStyle = "#0c1524bb";
      c.fillRect(0, 270, 1280, 115);
      c.textAlign = "center";
      c.font = "italic bold 58px sans-serif";
      c.fillStyle = "#f7e4bf";
      c.fillText(
        this.online && match.phase === "finished"
          ? `JOGADOR ${match.wins[0] >= match.roundsToWin ? 1 : 2} VENCEU`
          : match.message,
        640,
        345,
      );
      c.textAlign = "left";
    }
  }
  private box(b: Rect, color: string) {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(b.x, b.y, b.w, b.h);
  }
  private hud(m: Match) {
    const c = this.ctx;
    const ben = m.fighters[this.localSeat].omnitrix ? m.fighters[this.localSeat] : m.fighters.find(f => f.omnitrix);
    const omnitrix = ben?.omnitrix;
    const rivalWatch = m.fighters[1 - this.localSeat].omnitrix;
    Object.assign(this.canvas.dataset, {
      benSeat: ben?.id ?? "",
      nrgMode: omnitrix?.active === "nrg" ? (omnitrix.nrgReleased ? "released" : "contained") : "",
      nrgTicks: omnitrix?.nrgTicks ?? "",
      nrgCooldown: omnitrix?.nrgCooldown ?? 0,
      rivalNrgMode: rivalWatch?.active === "nrg" ? (rivalWatch.nrgReleased ? "released" : "contained") : "",
      rivalBenPhase: m.fighters[1 - this.localSeat].benPhase ? "active" : "",
      benPhase: ben?.benPhase ? "active" : "",
      benFlight: omnitrix?.flightTicks ? "nrg" : ben?.move?.ben?.aerialMotion ?? "",
      benCapture: m.capture?.ben?.moveId ?? "",
      benCaptureTick: m.capture?.ben ? m.capture.tick : "",
      benMoveTick: ben?.state === "attack" ? ben.stateFrame : "",
      echoClones: ben?.omnitrix?.echoClones?.filter(clone => !clone.fading).length ?? 0,
      gravityWell: ben?.omnitrix?.objects.some(object => object.id === "gravityDomain_light") ?? false,
      benObjects: omnitrix?.objects.map(object => object.id + ":" + (object.impactAge ?? object.age)).join(",") ?? "",
      p1Chill: m.fighters[0].chill?.freeze ?? 0,
      p2Chill: m.fighters[1].chill?.freeze ?? 0,
      omnitrixState: omnitrix?.transition ? "switching" : omnitrix?.holdTicks && omnitrix.holdTicks < omnitrixHoldTicks ? "holding" : omnitrix ? "ready" : "",
      omnitrixForm: omnitrix?.active ?? "",
      rivalOmnitrixForm: rivalWatch?.active ?? "",
      rivalBenGrowth: rivalWatch?.growth?.rank ?? "",
      rivalBenCharge: rivalWatch?.charge ?? "",
      rivalBenWalls: rivalWatch?.objects.filter(object => object.durability && !object.spent).length ?? "",
      omnitrixSheet: ben ? this.presentations[ben.id].animator.sprite().sheet : "",
      benGrowth: omnitrix?.growth?.rank ?? "",
      benCharge: omnitrix?.charge ?? "",
      benWalls: omnitrix?.objects.filter(object => object.durability && !object.spent).length ?? "",
      omnitrixSelection: omnitrix?.selected ?? "",
      omnitrixDialTicks: omnitrix?.dialTicks ?? "",
      omnitrixTransitionTicks: omnitrix?.transition?.ticks ?? "",
      omnitrixFacing: ben?.facing ?? "",
      omnitrixName: benAliens.find(form => form.id === omnitrix?.selected)?.name ?? "",
    });
    if (!m.cinematicActive) {
      // Bright stages need the same HUD contrast as the original dark test arena.
      c.fillStyle = "#07121b80";
      c.fillRect(0, 0, 1280, 138);
      c.fillRect(0, 601, 1280, 72);
    }
    for (let i = 0; i < 2; i++) {
      const f = m.fighters[i],
        x = i === 0 ? 50 : 750;
      c.fillStyle = "#e6e5df";
      c.font = "bold 22px sans-serif";
      c.fillText(f.data.name.toUpperCase(), x, 44);
      c.font = "12px monospace";
      c.fillStyle = i === 0 ? "#e5b16b" : "#73cbd5";
      c.fillText(
        this.online
          ? `${i + 1} / ${i === this.localSeat ? "VOCÊ" : "ADVERSÁRIO"}`
          : i === 0
            ? "01 / VOCÊ"
            : this.opponentLabel,
        x,
        64,
      );
      c.fillStyle = "#0b1420";
      c.fillRect(x, 78, 480, 27);
      c.fillStyle = i === 0 ? "#e5b16b" : "#73cbd5";
      const trail = 476 * this.healthBars[i].trail;
      c.fillStyle = "#b65d52";
      c.fillRect(i === 0 ? x + 2 : x + 478 - trail, 80, trail, 23);
      c.fillStyle = i === 0 ? "#e5b16b" : "#73cbd5";
      const w = Math.round(476 * this.healthBars[i].value);
      c.fillRect(i === 0 ? x + 2 : x + 478 - w, 80, w, 23);
      c.fillStyle = "#d8dfdf";
      c.font = "12px monospace";
      c.fillText(`${f.health} / ${f.data.health}`, x, 124);
      for (let r = 0; r < m.roundsToWin; r++) {
        c.fillStyle = m.wins[i] > r ? "#ffe1a5" : "#41515b";
        c.beginPath();
        c.arc(x + 460 - r * 21, 120, 6, 0, 7);
        c.fill();
      }
      {
        c.fillStyle = "#0b1420";
        c.fillRect(x, 627, 300, 14);
        c.fillStyle = i === 0 ? "#e5b16b" : "#73cbd5";
        c.fillRect(x + 2, 629, (296 * f.meter) / f.meterMaximum, 10);
        if (f.meterMaximum > 100) {
          c.fillStyle = "#0b1420";
          c.fillRect(x + 149, 627, 2, 14);
        }
        c.font = "11px monospace";
        c.fillStyle = i === 0 ? "#e5b16b" : "#73cbd5";
        c.fillText(
          f.asta ? `DEVIL UNION · ${f.meter >= astaUnionConfig.cost ? `PRONTA · ${this.superKey}` : Math.floor(f.meter)+"%"}` : f.domination ? `PANDEMONIUM · ${f.meter >= pandemoniumConfig.cost ? `PRONTA · ${this.superKey}` : Math.floor(f.meter) + "%"}` :
          f.data.id === benId ? `ALIEN X · ${f.meter >= f.meterMaximum ? `PRONTA · ${this.superKey}` : Math.floor(100 * f.meter / f.meterMaximum) + "%"}` : f.data.id === "kaneki"
            ? `CENTIPEDE · ${f.meter >= centipedeConfig.cost ? `PRONTA · ${this.superKey}` : Math.floor(100 * f.meter / centipedeConfig.cost) + "%"}`
            : f.data.id === "luffy"
            ? `JET GIGANT · ${f.meter >= f.meterMaximum ? `PRONTA · ${this.superKey}` : Math.floor((100 * f.meter) / f.meterMaximum) + "%"}`
            : f.data.id === "goku"
              ? `FÚRIA SAIYAJIN · ${f.meter >= f.meterMaximum ? `PRONTA · ${this.superKey}` : Math.floor((100 * f.meter) / f.meterMaximum) + "%"}`
              : f.data.id === "samurai"
                ? `MIL CORTES ${f.meter}%${f.meter >= 100 ? ` · ${this.superKey}` : ""}`
                : f.data.id === "sasuke"
                  ? `KIRIN · ${f.meter >= kirinConfig.cost ? `PRONTA · ${this.superKey}` : Math.floor(100 * f.meter / kirinConfig.cost) + "%"}`
                  : f.data.id === 'johnny' ? `SPIN · ${Math.floor(f.meter)}%`
                  : f.data.id === "yuta" ? `ENERGIA AMALDIÇOADA · ${Math.floor(f.meter)}%`
                  : `SUPER ${(f.meter / 100).toFixed(2)} / 2 · ROAD ROLLER · ${this.superKey}`,
          x,
          617,
        );
      }
      if (f.domination) drawDomination(c, f.domination, x, m.frame);
      if (f.asta) drawAstaSwordHud(c,f,x);
      if (f.johnny) drawJohnnyHud(c,f,x,this.chainKeys[0],this.chainKeys[1],this.chainKeys[2],this.partnerKey);
      if (f.yuta) {
        drawYutaCollaboration(c,f,x,this.chainKeys);
      }
      if (f.omnitrix)
        drawOmnitrixHud(c, f.omnitrix, i, this.chainKeys[2],
          !omnitrixCanBrowse(f.state) || f.knockedDown || Boolean(m.capture) || m.cinematicActive || m.temporal.isFrozen(i),
          this.sprites.get(portraitSheet(f.omnitrix.selected)));
      if (f.data.id === "sasuke") drawCurseHud(c, f, x);
      if (f.data.id === "dio") {
        const clock = m.temporal.s.ledger[i];
        const label = m.temporal.active
          ? m.temporal.s.owner === i
            ? `TEMPO PARADO · ${(m.temporal.s.remaining / 60).toFixed(1)}s`
            : "TEMPO CONGELADO"
          : clock.cooldown > 0
            ? `TEMPO · RECARGA ${(clock.cooldown / 60).toFixed(1)}s · USOS ${clock.uses}`
            : "TEMPO PRONTO · → ↓ + L";
        c.font = "11px monospace";
        c.fillStyle = m.temporal.active
          ? "#c8b6f4"
          : clock.cooldown
            ? "#a8b4c7"
            : "#a4dfc0";
        c.fillText(label, x, 151);
        if (clock.cooldown > 0) {
          c.fillStyle = "#273646";
          c.fillRect(x, 158, 180, 3);
          c.fillStyle = "#afa0d8";
          c.fillRect(
            x,
            158,
            Math.round(
              180 * (1 - clock.cooldown / m.temporal.cooldownFor(clock.uses)),
            ),
            3,
          );
        }
      }
    }
    c.textAlign = "center";
    c.fillStyle = "#f3ead8";
    c.font = "bold 48px monospace";
    c.fillText(
      m.rules.training ? "∞" : String(Math.ceil(m.timer / 60)).padStart(2, "0"),
      640,
      103,
    );
    c.font = "11px monospace";
    c.fillStyle = "#8d9ca5";
    c.fillText(m.rules.training ? "TREINAMENTO" : this.contextLabel.replace("MELHOR DE 3", `MELHOR DE ${m.roundsToWin * 2 - 1}`), 640, 124);
    const capture = m.capture;
    const tech = kanekiTechnique(capture?.kaneki?.specialId);
    const chain = capture?.kaneki?.chain;
    if (capture?.kaneki && chain) {
      const picking = chain.phase === "choice1" || chain.phase === "choice2" || chain.phase === "connected";
      const second = chain.phase === "choice2";
      const long = chain.origin === "kaguneGrab";
      const finalizing = second || directChain(chain);
      const route = capture.kaneki.route;
      const starter = ["PUXAR", long ? "PÊNDULO" : "ARREMESSAR", long ? "SUSPENDER" : "LANÇAR"];
      const options = chainButtons.flatMap((button, i) => {
        if (!finalizing) return [`${this.chainKeys[i]}  ${starter[i]}`];
        const finish = chainFinisher(chain, button, route);
        return finish ? [`${this.chainKeys[i]}  ${chainNames[finish].toUpperCase()}`] : [];
      });
      c.fillStyle = "#18111eea";
      c.fillRect(340, 136, 600, 44);
      c.fillStyle = "#ffd2df";
      c.font = "bold 13px monospace";
      const view = this.localSeat === capture.victim && this.online;
      const title = chain.finish ? chainNames[chain.finish].toUpperCase() : chain.phase === "opener" || chain.phase === "outro"
        ? kanekiSpecialNames[tech!.family].toUpperCase() : picking
        ? options.join("   ·   ") : capture.kaneki.route === "launch" ? "LANÇAMENTO" :
          capture.kaneki.route === "pull" ? "PUXÃO RINKAKU" : "ARREMESSO";
      c.fillText(title, 640, 156, 574);
      if (picking || long) {
        const duration = chainWindow(chain, second);
        const remaining = duration - (long ? m.frame - chain.started : chain.phase === "connected" ? 0 : Math.max(0, capture.tick - chain.since));
        c.fillStyle = "#f08a9d";
        c.fillRect(352, 171, 576 * Math.max(0, remaining / duration), 3);
      }
      if (centipedeConversion(m, capture) && (!this.online || this.localSeat === capture.attacker)) {
        c.fillStyle = "#ffbb92";
        c.font = "bold 11px monospace";
        c.fillText(`${this.superKey} · CENTIPEDE`, 835, 195);
      }
      if (long) {
        const key = this.chainKeys[chainButtons.indexOf(resistanceButton(chain))];
        const remaining = Math.max(0, kaguneGrabLimit - (m.frame - chain.started));
        const instruction = canResistChain(chain, capture.tick) ? ` · PRÓXIMO ${key}` : "";
        c.fillStyle = "#d0f4ed";
        c.font = "11px monospace";
        c.fillText(`${(remaining / 60).toFixed(1)} s · RESISTÊNCIA ${chain.resistance ?? 0}/${resistanceGoal}${instruction}`, 640, 195);
      } else if (second && view) {
        c.fillStyle = "#f7d9e3";
        c.font = "11px monospace";
        c.fillText(chain.escape ? "TENTATIVA REGISTRADA" : "ESCAPE · LEIA O BOTÃO DE KANEKI · 1 TENTATIVA", 640, 195);
      }
    } else if (tech && tech.family !== "kaguneGrab") {
      c.fillStyle = "#ffd2df";
      c.font = "bold 17px monospace";
      c.fillText(kanekiSpecialNames[tech.family].toUpperCase(), 640, 161);
    } else if (capture?.kaneki) {
      const route = capture.kaneki.route;
      c.fillStyle = "#18111e";
      c.fillRect(440, 138, 400, 49);
      c.fillStyle = "#ffd2df";
      c.font = "bold 14px monospace";
      c.fillText(route ? { pull: "PUXAR", throw: "ARREMESSAR", launch: "LANÇAR" }[route] : "LEVE · PUXAR   MÉDIO · ARREMESSAR   FORTE · LANÇAR", 640, 158);
      if (!route) {
        c.fillStyle = "#f08a9d";
        c.fillRect(451, 174, 378 * Math.max(0, Math.min(1, (captureWindup + captureWindow - capture.tick) / captureWindow)), 3);
      }
    }
    c.textAlign = "left";
  }
}
