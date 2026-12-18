import {johnnyScenePose} from '../engine/johnny-scenes';
import type { Fighter } from "../engine/combat";
import { tickJohnnyAnimation } from './johnny-animations';
import { yutaScenePose } from "../engine/yuta-super";
import {yutaRelayPose} from "../engine/yuta-relay-cinematic";
import { entranceAnimationSets, seekEntrance } from "./entrance-animations";
import { reactionFor } from "../engine/lifecycle";
import { Animator, metadata, type AnimationData } from "./animator";
import { benAnimation, feedbackWalkOffset, tickBenAnimation } from "./ben-animations";
import type { BenAlien } from "../engine/ben-omnitrix";
import { KanekiPresentation } from "./kaneki-presentation";
import { SasukePresentation } from "./sasuke-presentation";
import { LuffyMotionPresentation } from "./luffy-motion";
import { DioMotionPresentation } from "./dio-motion";
import { GokuMotionPresentation } from "./goku-motion";
import gokuCombatAnimation from "../data/goku-combat-animations.json";
import gokuSpecialAnimation from "../data/goku-special-animations.json";
import fury from "../data/goku-fury-animations.json";
import { GokuCombatPresentation } from "./goku-combat";
import { animationTick } from "../engine/pace";
import { xebecId } from "../engine/xebec";
import { astaAnimation, tickAsta, astaVisualSword } from "./asta-animations";

/** Selects visual phases without driving physics from animation frames. */
export class FighterPresentation {
  animator: Animator;
  private entranceAnimator?: Animator;
  private gameplayAnimator?: Animator;
  private benVisual?: "human" | BenAlien | "nrgReleased" | "alienX";
  private benGrowth = 0;
  private astaSword?: string;
  private kaneki?: KanekiPresentation;
  private sasukeMotion?: SasukePresentation;
  private luffyMotion?: LuffyMotionPresentation;
  private dioMotion?: DioMotionPresentation;
  private gokuMotion?: GokuMotionPresentation;
  private gokuCombat?: GokuCombatPresentation;
  constructor(data: AnimationData = metadata) {
    this.animator = new Animator(
      data.sheet.startsWith("goku/")
        ? {
            ...data,
            clips: {
              ...data.clips,
              ...gokuCombatAnimation.clips,
              ...gokuSpecialAnimation.clips,
              ...fury.clips,
            },
          }
        : data,
    );
    if (data.sheet.startsWith("sasuke/"))
      this.sasukeMotion = new SasukePresentation(this.animator);
    if (data.sheet.startsWith("luffy/"))
      this.luffyMotion = new LuffyMotionPresentation(this.animator);
    if (data.sheet.startsWith("dio/"))
      this.dioMotion = new DioMotionPresentation(this.animator);
    if (data.sheet.startsWith("goku/"))
      this.gokuMotion = new GokuMotionPresentation(this.animator);
    if (data.sheet.startsWith("goku/"))
      this.gokuCombat = new GokuCombatPresentation(this.animator);
  }
  private wasCrouched = false;
  private previousMove = "";
  private previousState = "";
  private previousStateFrame = -1;
  get plantedFoot() {
    return this.gokuMotion?.plantedFoot;
  }
  renderRootX(fighter: Fighter) {
    if(this.gameplayAnimator) return Math.round(fighter.x);
    return this.kaneki?.rootX(fighter) ?? this.gokuMotion?.renderRootX(fighter) ??
      Math.round(fighter.x + feedbackWalkOffset(fighter));
  }
  kagunes(fighter: Fighter) {
    if(this.gameplayAnimator) return [];
    return this.kaneki?.worldKagunes(fighter) ?? [];
  }

  tick(fighter: Fighter, preview?: Animator) {
    if (preview) {
      this.animator = preview;
      return;
    }
    if(fighter.match?.phase==="intro" && fighter.match.intro.full &&
        !fighter.match.intro.skipped && fighter.state==="entrance" && entranceAnimationSets[fighter.data.id]) {
      this.entranceAnimator ??= new Animator(entranceAnimationSets[fighter.data.id]);
      this.gameplayAnimator ??= this.animator;
      this.animator=this.entranceAnimator;
      seekEntrance(this.animator,fighter.data.id,fighter.stateFrame);
      return;
    }
    if(this.gameplayAnimator) {
      this.animator=this.gameplayAnimator;
      this.gameplayAnimator=undefined;
    }
    if(fighter.yuta?.manifest.remaining&&fighter.state==='attack'&&/^(stand|air)_/.test(fighter.moveId)&&!fighter.moveId.includes('yuta')){
      const clip=fighter.moveId.startsWith('air_')?fighter.moveId==='air_light'?'yutaManifestAirLight':fighter.moveId==='air_medium'?'yutaManifestAirCross':'yutaManifestAirHeavy':fighter.moveId==='stand_light'?'yutaManifestLight':fighter.moveId==='stand_medium'?'yutaManifestCross':'yutaManifestHeavy';
      this.animator.update(clip);this.animator.seekTick(fighter.stateFrame);return;
    }
    if(fighter.yuta?.beam.active&&fighter.state==='attack'&&fighter.moveId==='yutaPureLoveBeam'){
      this.animator.update(fighter.yuta.beam.active.full?'yutaPureLoveBeamFull':'yutaPureLoveBeam');this.animator.seekTick(fighter.stateFrame);return;
    }
    if(fighter.yuta?.rika.holding&&fighter.yuta.rika.full&&fighter.state==='attack'){
      const t=fighter.yuta.rika.tick;this.animator.update(t<8?'yutaRikaGrab':'yutaManifestCross');this.animator.seekTick(t<8?t:(t-8)%16);return;
    }
    const spinPose=johnnyScenePose(fighter);
    if(spinPose){const clip=[spinPose.clip,"hitAir","damageAir","grabbed","idle"].find(x=>this.animator.hasClip(x))!;this.animator.update(clip);this.animator.seekTick(spinPose.tick);return;}
    const relayPose=fighter.match&&yutaRelayPose(fighter.match,fighter);
    if(relayPose){const clip=[relayPose.clip,'hitAir','damageAir','grabbed','idle'].find(id=>this.animator.hasClip(id))!;this.animator.update(clip);this.animator.seekTick(relayPose.tick);return;}
    const yutaScene=fighter.match?.yutaScene;
    if(yutaScene){
      const victim=yutaScene.kind==="manifest"?"idle":yutaScene.tick>=424&&yutaScene.tick<493?"grabbed":fighter.y<540?"damageAir":"damageHeavy";
      const pose=yutaScene.attacker===fighter.id?yutaScenePose(yutaScene):{clip:fighter.data.reactionClips?.[victim as "damageAir"]??victim,tick:yutaScene.tick%12};
      const clip=[pose.clip,"damageAir","hitstun","grabbed","idle"].find(id=>this.animator.hasClip(id))!;
      this.animator.update(clip);this.animator.seekTick(pose.tick);return;
    }
    if (fighter.state === "victory" && fighter.domination?.finishingPressure && fighter.stateFrame < 50) {
      this.animator.update("xebecKingWill");
      this.animator.seekTick(45 + fighter.stateFrame);
      return;
    }
    if (fighter.data.id !== "ben" && fighter.hakiReaction) {
      const t = fighter.stateFrame;
      const brace = ["guardImpactStand", "guardStand", "guardHigh"];
      const buckle = ["damageCrouch", "guardCrouch", "crouchIdle"];
      const poses = fighter.hakiReaction === "collapse"
        ? t < 7 ? brace : t < 17 ? buckle : ["downed", "ko"]
        : fighter.airborne ? ["falling", "damageAir", "launched"]
          : t < 6 ? brace : fighter.stun > 7 ? buckle : ["crouchEnd", ...brace];
      const clip = poses.map(name => fighter.data.reactionClips?.[name] ?? name)
        .find(name => this.animator.hasClip(name));
      if (clip) {
        this.animator.update(clip);
        this.animator.seekTick(fighter.stateFrame);
        return;
      }
    }
    if (fighter.data.id !== "ben" && (fighter.match?.pandemonium?.victim === fighter.id || fighter.match?.astaUnion?.victim === fighter.id) &&
        fighter.state === "grabbed" && fighter.actionClip) {
      const pose = reactionFor(fighter);
      const clip = pose && this.animator.hasClip(pose.clip) ? pose.clip :
        this.animator.hasClip("grabbed") ? "grabbed" : "idle";
      this.animator.update(clip);
      this.animator.seekTick(pose?.tick ?? fighter.stateFrame);
      return;
    }
    if (fighter.johnny && !preview) { tickJohnnyAnimation(fighter,this.animator); return; }
    if (fighter.asta) {
      const sword=astaVisualSword(fighter);
      if(this.astaSword!==sword){this.animator=new Animator(astaAnimation(sword));this.astaSword=sword;}
      tickAsta(fighter,this.animator);
      return;
    }
    if (fighter.data.id === "ben") {
      const watch = fighter.omnitrix;
      const superState = fighter.match?.alienX;
      const transformed = superState?.attacker === fighter.id && fighter.state === "cinematic" &&
        fighter.actionClip !== "alienXWatch" && fighter.actionClip !== "alienXReturn";
      const form = transformed ? "alienX" : watch?.nrgReleased ? "nrgReleased" : watch?.active ?? "human";
      const growth = fighter.omnitrix?.growth?.rank ?? 0;
      if (form !== this.benVisual || growth !== this.benGrowth) {
        this.animator = new Animator(benAnimation(form, growth));
        this.benVisual = form;
        this.benGrowth = growth;
      }
      tickBenAnimation(fighter, this.animator);
      return;
    }
    if (fighter.data.id === "kaneki") {
      this.kaneki ??= new KanekiPresentation(fighter, this.animator);
      this.kaneki.step(fighter);
      return;
    }
    if (this.sasukeMotion) {
      this.sasukeMotion.tick(fighter);
      return;
    }
    if (this.luffyMotion) {
      this.luffyMotion.tick(fighter);
      return;
    }
    // A guard is also an idle/crouch physics state. Give its explicit reaction
    // priority while still updating the locomotion history for the next step.
    const priorityReaction =
      fighter.data.id === "dio" ||
      (fighter.data.id === "goku" &&
        ![
          "idle",
          "walk",
          "crouch",
          "air",
          "jumpStart",
          "landing",
          "dash",
        ].includes(fighter.state))
        ? reactionFor(fighter)
        : undefined;
    const handled =
      this.dioMotion?.tick(fighter) ?? this.gokuMotion?.tick(fighter);
    if (
      fighter.data.id === "goku" &&
      fighter.state === "attack" &&
      fighter.move?.special === "teleport" &&
      fighter.move.gokuStrength === "heavy" &&
      !fighter.airborne &&
      fighter.attackPhase === "recovery"
    ) {
      this.animator.update("landing");
      this.animator.seekTick(
        Math.min(
          7,
          fighter.stateFrame - fighter.move.startup - fighter.move.active,
        ),
      );
      return;
    }
    if (this.gokuCombat?.tick(fighter)) return;
    if (priorityReaction) {
      this.animator.update(priorityReaction.clip);
      // Hold the final Goku KO drawing instead of restarting on defeat.
      this.animator.seekTick(
        fighter.data.id === "goku" && fighter.state === "defeat"
          ? Number.MAX_SAFE_INTEGER
          : priorityReaction.tick,
      );
      return;
    }
    const lift = fighter.stand?.s.ownerLiftFrame ?? -1;
    if (
      fighter.data.id === "dio" &&
      lift > 0 &&
      fighter.airborne &&
      ["air", "attack"].includes(fighter.state)
    ) {
      this.animator.update("commandJumpLink");
      this.animator.seekTick(lift - 1);
      return;
    }
    if (handled) return;
    let clip: string = "idle";
    let sync: number | undefined;
    const current = this.animator.clipName;
    const crouched = fighter.state === "crouch";
    const reaction = reactionFor(fighter);
    if (reaction) {
      if (fighter.data.id !== xebecId || this.animator.hasClip(reaction.clip)) {
        clip = reaction.clip;
        sync = reaction.tick;
      } else {
        clip = fighter.airborne ? "jumpFall" : crouched ? "crouchIdle" : "idle";
      }
    } else if (fighter.state === "attack") {
      clip =
        fighter.state === "attack" &&
        this.animator.hasClip(
          fighter.move?.airTeleport ? "teleport_air" : fighter.moveId,
        )
          ? fighter.move?.airTeleport
            ? "teleport_air"
            : fighter.moveId
          : fighter.state;
      if (
        fighter.data.id === "dio" &&
        fighter.moveId === "stand_heavy" &&
        fighter.attackPhase === "recovery"
      ) {
        clip = "commandRecovery";
        sync =
          fighter.stateFrame - fighter.move!.startup - fighter.move!.active;
      }
    } else if (fighter.state === "jumpStart" || fighter.state === "landing") {
      clip = fighter.state;
      const definition = metadata.clips[fighter.state];
      const ticks = definition.frames.length * definition.ticks;
      sync =
        fighter.data.id === xebecId || fighter.data.id === "yuta"
          ? fighter.stateFrame
          : (fighter.stateFrame * ticks) /
            (fighter.state === "jumpStart"
              ? (fighter.data.locomotion?.jumpStartup ?? 4)
              : (fighter.data.locomotion?.landingTicks ?? 6));
    } else if (fighter.state === "dash") {
      clip =
        fighter.dashDirection === fighter.facing ? "dashForward" : "backdash";
    } else if (fighter.airborne) {
      clip =
        fighter.vy < -3 ? "jumpRise" : fighter.vy > 3 ? "jumpFall" : "jumpApex";
    } else if (crouched) {
      clip =
        !this.wasCrouched ||
        (current === "crouchStart" && !this.animator.endsOnNextTick)
          ? "crouchStart"
          : "crouchIdle";
    } else if (fighter.state === "walk") {
      clip =
        fighter.input.direction === fighter.facing ? "walkForward" : "walkBack";
    } else if (
      this.wasCrouched ||
      (current === "crouchEnd" && !this.animator.endsOnNextTick)
    ) {
      clip = "crouchEnd";
    }
    const restart =
      (fighter.state === "attack" && fighter.moveId !== this.previousMove) ||
      (fighter.stateFrame === 0 &&
        (this.previousStateFrame !== 0 ||
          this.previousState !== fighter.state));
    this.animator.update(clip, restart);
    if (sync !== undefined) this.animator.seekTick(sync);
    else if (fighter.yuta && fighter.state === "attack") this.animator.seekTick(fighter.stateFrame);
    else if (fighter.state === "attack" && fighter.move?.poses)
      this.animator.seekTick(animationTick(fighter.move, fighter.stateFrame));
    this.previousMove = fighter.moveId;
    this.previousState = fighter.state;
    this.previousStateFrame = fighter.stateFrame;
    this.wasCrouched = crouched;
  }
}
