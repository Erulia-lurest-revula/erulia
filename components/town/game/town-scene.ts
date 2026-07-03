/**
 * Exterior town map (Gate UI-B.5 game-feel pass):
 *  - camera: zoomed-out default, smooth follow + look-ahead, wheel zoom
 *    persisted to prefs, first-visit cinematic pull-out
 *  - character-v2 player with 4-dir walk anims + facing-direction interact
 *    priority, footstep dust, interactable highlight ring
 *  - day/night synced to Copenhagen time, lit windows on working agents'
 *    houses, ambient fireflies/leaves
 *  - progression cosmetics (flowers/banners/fountain sparkle) DERIVED from
 *    the ledger — display-only
 * State stays adapter-driven; nothing here decides or writes.
 */

import * as Phaser from "phaser";
import { TILE_SIZE, TILESET_MANIFEST as T } from "@/lib/command-center/tileset-manifest";
import { AGENT_ROSTER } from "@/lib/command-center/roster";
import { agentLook } from "@/lib/command-center/identity";
import {
  clampZoom,
  isReducedMotion,
  loadPrefs,
  savePrefs,
  ZOOM_MIN,
  type TownPrefs,
} from "@/lib/command-center/prefs";
import { townLevel, townXp } from "@/lib/command-center/progression";
import { townEvents } from "../event-bus";
import { townAudio } from "../audio";
import { buildingLabels, cameraView, trackedQuest } from "../camera-feed";
import { hex } from "@/lib/command-center/identity";
import { worldState, type WorldSnapshot } from "../world-state";
import {
  BUILDINGS,
  doorPosition,
  isPath,
  MAP_H,
  MAP_W,
  PLAYER_SPAWN,
  PROPS,
  QUEUE_SLOTS,
  TREE_CLUMPS,
  type BuildingDef,
} from "./layout";
import { generateTextures } from "./textures";
import { charKey, ensureAllCharacters, FRAME_INDEX, refreshPlayerCharacter } from "./characters";
import { currentPhase, PHASE_OVERLAY, WINDOW_GLOW_ALPHA, type DayPhase } from "./day-night";
import { Villager } from "./villager";
import type { Interactable, RoomSpawn } from "./room-scene";

const SPEED = 185;
const RIDE_SPEED: Record<string, number> = { walk: SPEED, segway: 265, cart: 345 };
const INTERACT_RANGE = 60;
const LOOKAHEAD = 42;

/** Label illustrations per building key (DOM label layer, not canvas text). */
const LABEL_ICONS: Record<string, string> = {
  "command-center": "🎖️",
  "signal-post": "📡",
  studio: "🎬",
  beacon: "🧭",
  ledger: "📊",
  workshop: "🔧",
  chronicle: "✍️",
  chamber: "📅",
  archive: "📚",
  watchtower: "🔭",
  "town-hall": "🏛️",
  "gate-house": "📜",
  "archive-hall": "🗄️",
  "player-house": "🏡",
  hq: "🏢",
};

type KeyMap = Record<
  "W" | "A" | "S" | "D" | "E" | "SPACE" | "UP" | "DOWN" | "LEFT" | "RIGHT" | "M",
  Phaser.Input.Keyboard.Key
>;

interface TownSceneData {
  spawn?: RoomSpawn;
}

interface WindowLight {
  agentId: string;
  glow: Phaser.GameObjects.Image;
}

export class TownScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private keys!: KeyMap;
  private interactables: Interactable[] = [];
  private queueVillagers: Villager[] = [];
  private queueInteractables: Interactable[] = [];
  private activePrompt: string | null = null;
  private uiOpen = false;
  private reducedMotion = false;
  private spawn: RoomSpawn = PLAYER_SPAWN;
  private prefs!: TownPrefs;
  // camera
  private targetZoom = 1.2;
  private lookX = 0;
  private lookY = 0;
  private zoomDirtyAt = 0;
  // feel
  private facing = new Phaser.Math.Vector2(0, 1);
  private nextDustAt = 0;
  private ring!: Phaser.GameObjects.Image;
  // ride
  private vehicle: Phaser.GameObjects.Image | null = null;
  // quest guidance
  private questTarget: { title: string; x: number; y: number } | null = null;
  private guideArrow: Phaser.GameObjects.Image | null = null;
  private guideBeacon: Phaser.GameObjects.Image | null = null;
  // map overview toggle (M)
  private zoomBeforeMap: number | null = null;
  // world dressing
  private windowLights: WindowLight[] = [];
  private overlay!: Phaser.GameObjects.Rectangle;
  private phase: DayPhase = "day";
  private cosmeticsLevel = -1;
  private ambient: Phaser.GameObjects.Image[] = [];

  constructor() {
    super("town");
  }

  init(data: TownSceneData) {
    this.spawn = data.spawn ?? PLAYER_SPAWN;
    this.interactables = [];
    this.queueVillagers = [];
    this.queueInteractables = [];
    this.windowLights = [];
    this.ambient = [];
    this.activePrompt = null;
    this.uiOpen = false;
    this.cosmeticsLevel = -1;
  }

  create() {
    this.prefs = loadPrefs(window.localStorage);
    townAudio.setMuted(this.prefs.muted);
    generateTextures(this);
    ensureAllCharacters(this, this.prefs);
    this.reducedMotion = isReducedMotion(this.prefs);

    const unsubPanel = townEvents.on("panelOpen", (open) => {
      this.uiOpen = open;
    });
    const unsubPrefs = townEvents.on("prefsChanged", (prefs) => this.applyPrefs(prefs));
    const unsubShake = townEvents.on("shake", () => {
      if (!this.reducedMotion) this.cameras.main.shake(180, 0.005);
    });
    const unsubTrack = townEvents.on("trackQuest", (quest) => this.setQuestTarget(quest));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsubPanel();
      unsubPrefs();
      unsubShake();
      unsubTrack();
      cameraView.current = { ...cameraView.current, inTown: false };
      buildingLabels.current = [];
    });

    // Building name labels — rendered by the DOM overlay (camera-feed.ts).
    buildingLabels.current = BUILDINGS.map((def) => ({
      id: def.key,
      name: def.kind === "agent-house" ? def.label : def.label.replace(/ \(.*\)$/, ""),
      color: hex(def.kind === "agent-house" ? agentLook(def.key).color : (def.color ?? 0x8a8a8a)),
      icon: LABEL_ICONS[def.key] ?? "🏠",
      worldX: (def.tx + def.w / 2) * TILE_SIZE,
      worldY: def.ty * TILE_SIZE - 8,
    }));

    this.bakeGround();
    const solids = this.physics.add.staticGroup();
    this.plantTrees(solids);
    for (const def of BUILDINGS) this.buildBuilding(solids, def);
    this.placeProps(solids);

    // Player (character v2).
    this.player = this.physics.add.sprite(
      this.spawn.tx * TILE_SIZE + TILE_SIZE / 2,
      this.spawn.ty * TILE_SIZE + TILE_SIZE / 2,
      charKey("player"),
      String(FRAME_INDEX["down-idle"]),
    );
    this.player.setOrigin(0.5, 0.78);
    this.player.body!.setSize(24, 16);
    this.player.body!.setOffset(12, 46);
    this.player.setCollideWorldBounds(true);
    this.physics.world.setBounds(0, 0, MAP_W * TILE_SIZE, MAP_H * TILE_SIZE);
    this.physics.add.collider(this.player, solids);
    this.dustBurst(this.player.x, this.player.y + 8, 3); // arrival puff
    townAudio.play("door");
    this.syncVehicle();

    // Interact highlight ring.
    this.ring = this.add.image(0, 0, T.ring.key).setVisible(false).setDepth(4);
    if (!this.reducedMotion) {
      this.tweens.add({
        targets: this.ring,
        scaleX: 1.12,
        scaleY: 1.12,
        alpha: 0.55,
        duration: 520,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    // Camera: smooth follow + look-ahead + persisted zoom + intro pull-out.
    const cam = this.cameras.main;
    cam.setBounds(0, 0, MAP_W * TILE_SIZE, MAP_H * TILE_SIZE);
    cam.setRoundPixels(true);
    this.targetZoom = clampZoom(this.prefs.zoom);
    const firstVisit = !window.sessionStorage.getItem("cc-town-intro");
    if (firstVisit) window.sessionStorage.setItem("cc-town-intro", "1");
    cam.setZoom(firstVisit && !this.reducedMotion ? 2.2 : this.targetZoom);
    const lerp = this.reducedMotion ? 1 : 0.08;
    cam.startFollow(this.player, true, lerp, lerp);

    this.input.on(
      "wheel",
      (_p: unknown, _o: unknown, _dx: number, dy: number) => {
        this.zoomBeforeMap = null; // wheel takes over from the M overview
        this.targetZoom = clampZoom(this.targetZoom * (1 - dy * 0.0012));
        this.zoomDirtyAt = this.time.now;
      },
    );

    // Day/night overlay above the world, below DOM overlays.
    this.overlay = this.add
      .rectangle(
        (MAP_W * TILE_SIZE) / 2,
        (MAP_H * TILE_SIZE) / 2,
        MAP_W * TILE_SIZE,
        MAP_H * TILE_SIZE,
        0xffffff,
        0,
      )
      .setBlendMode(Phaser.BlendModes.MULTIPLY)
      .setDepth(9000);
    this.applyPhase(currentPhase(this.prefs.timeMode));
    this.time.addEvent({ delay: 60_000, loop: true, callback: () => this.applyPhase(currentPhase(this.prefs.timeMode)) });

    this.keys = this.input.keyboard!.addKeys("W,A,S,D,E,SPACE,UP,DOWN,LEFT,RIGHT,M") as KeyMap;

    const unsubWorld = worldState.subscribe((snapshot) => this.syncWorld(snapshot));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsubWorld();
      for (const v of this.queueVillagers) v.destroy();
    });

    // Resume a quest tracked while indoors.
    if (trackedQuest.current) this.setQuestTarget(trackedQuest.current);
  }

  update(time: number) {
    // Camera zoom easing + persistence (runs even while panels are open).
    const cam = this.cameras.main;
    cameraView.current = {
      x: cam.worldView.x,
      y: cam.worldView.y,
      zoom: cam.zoom,
      inTown: true,
    };
    cam.setZoom(
      this.reducedMotion
        ? this.targetZoom
        : cam.zoom + (this.targetZoom - cam.zoom) * 0.09,
    );
    // Persist wheel zoom — but never the temporary M-overview zoom.
    if (this.zoomDirtyAt > 0 && time - this.zoomDirtyAt > 700) {
      this.zoomDirtyAt = 0;
      if (this.zoomBeforeMap === null) {
        this.prefs = { ...this.prefs, zoom: this.targetZoom };
        savePrefs(window.localStorage, this.prefs);
      }
    }

    if (this.uiOpen) {
      this.player.setVelocity(0, 0);
      this.player.stop();
      return;
    }

    // M — toggle between full-town overview and the previous zoom.
    if (Phaser.Input.Keyboard.JustDown(this.keys.M)) {
      if (this.zoomBeforeMap === null) {
        this.zoomBeforeMap = this.targetZoom;
        this.targetZoom = ZOOM_MIN;
      } else {
        this.targetZoom = this.zoomBeforeMap;
        this.zoomBeforeMap = null;
      }
    }

    // Movement + walk anims + facing.
    const k = this.keys;
    const vx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const vy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(vx, vy);
    body.velocity.normalize().scale(RIDE_SPEED[this.prefs.ride] ?? SPEED);
    const moving = vx !== 0 || vy !== 0;
    const riding = this.vehicle !== null;
    const key = charKey("player");
    if (moving) {
      this.facing.set(vx, vy).normalize();
      if (riding) {
        // Standing on the ride — no walk cycle, the vehicle does the moving.
        this.player.setFrame(
          String(Math.abs(vx) >= Math.abs(vy) ? FRAME_INDEX["side-idle"] : vy < 0 ? FRAME_INDEX["up-idle"] : FRAME_INDEX["down-idle"]),
        );
        this.player.setFlipX(Math.abs(vx) >= Math.abs(vy) && vx < 0);
      } else if (Math.abs(vx) >= Math.abs(vy)) {
        this.playIfNot(`${key}-walk-side`);
        this.player.setFlipX(vx < 0);
      } else {
        this.playIfNot(vy < 0 ? `${key}-walk-up` : `${key}-walk-down`);
        this.player.setFlipX(false);
      }
      if (!this.reducedMotion && time > this.nextDustAt) {
        this.nextDustAt = time + (riding ? 130 : 240);
        this.dustBurst(this.player.x - vx * 8, this.player.y + 10, 1);
        if (!riding) townAudio.play("step");
      }
    } else {
      this.player.stop();
      this.player.setFrame(
        String(
          Math.abs(this.facing.x) >= Math.abs(this.facing.y)
            ? FRAME_INDEX["side-idle"]
            : this.facing.y < 0
              ? FRAME_INDEX["up-idle"]
              : FRAME_INDEX["down-idle"],
        ),
      );
    }
    this.player.setDepth(this.player.y);
    if (this.vehicle) {
      this.vehicle
        .setPosition(this.player.x, this.player.y + 6)
        .setDepth(this.player.y - 1)
        .setFlipX(this.facing.x < 0);
    }

    // Look-ahead follow offset, eased.
    const targetLookX = this.facing.x * (moving ? LOOKAHEAD : 0);
    const targetLookY = this.facing.y * (moving ? LOOKAHEAD : 0);
    const ease = this.reducedMotion ? 1 : 0.05;
    this.lookX += (targetLookX - this.lookX) * ease;
    this.lookY += (targetLookY - this.lookY) * ease;
    cam.setFollowOffset(-this.lookX, -this.lookY);

    this.checkInteractables();
    this.updateQuestGuidance();
  }

  // ─── Quest tracking (click a quest → get guided there) ─────────────────

  private setQuestTarget(quest: { title: string; buildingKey: string } | null): void {
    this.guideArrow?.destroy();
    this.guideBeacon?.destroy();
    this.guideArrow = null;
    this.guideBeacon = null;
    this.questTarget = null;
    if (!quest) return;
    const door = doorPosition(quest.buildingKey);
    if (!door) return;
    this.questTarget = { title: quest.title, ...door };
    this.guideArrow = this.add.image(this.player.x, this.player.y - 64, T.guideArrow.key).setDepth(9200);
    this.guideBeacon = this.add
      .image(door.x, door.y, T.ring.key)
      .setDepth(door.y - 30)
      .setScale(1.6)
      .setTint(0xd8a62a);
    if (!this.reducedMotion) {
      this.tweens.add({
        targets: this.guideBeacon,
        scaleX: 2.1,
        scaleY: 2.1,
        alpha: 0.4,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  private updateQuestGuidance(): void {
    if (!this.questTarget || !this.guideArrow) return;
    const dx = this.questTarget.x - this.player.x;
    const dy = this.questTarget.y - this.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 90) {
      const title = this.questTarget.title;
      this.setQuestTarget(null);
      trackedQuest.current = null;
      townAudio.play("chime");
      townEvents.emit("questArrived", { title });
      return;
    }
    const angle = Math.atan2(dy, dx);
    const bob = this.reducedMotion ? 0 : Math.sin(this.time.now / 220) * 3;
    this.guideArrow
      .setPosition(this.player.x + Math.cos(angle) * 46, this.player.y - 58 + bob + Math.sin(angle) * 18)
      .setRotation(angle)
      .setDepth(9200);
  }

  private playIfNot(animKey: string): void {
    if (this.player.anims.currentAnim?.key !== animKey || !this.player.anims.isPlaying) {
      this.player.play(animKey);
    }
  }

  /** Facing-direction priority: prefer what the player is looking at. */
  private checkInteractables(): void {
    let nearest: Interactable | null = null;
    let bestScore = Number.POSITIVE_INFINITY;
    let nearestPos = { x: 0, y: 0 };
    const px = this.player.x;
    const py = this.player.y + 12;
    for (const it of [...this.interactables, ...this.queueInteractables]) {
      const pos = it.follow ? it.follow() : it;
      const d = Phaser.Math.Distance.Between(px, py, pos.x, pos.y);
      if (d > INTERACT_RANGE + 14) continue;
      const dot =
        d > 0.01
          ? ((pos.x - px) / d) * this.facing.x + ((pos.y - py) / d) * this.facing.y
          : 1;
      const score = d - 44 * Math.max(0, dot);
      if (score < bestScore && d <= INTERACT_RANGE + (dot > 0.6 ? 14 : 0)) {
        bestScore = score;
        nearest = it;
        nearestPos = pos;
      }
    }
    const label = nearest?.label ?? null;
    if (label !== this.activePrompt) {
      this.activePrompt = label;
      townEvents.emit("prompt", label);
    }
    this.ring.setVisible(nearest !== null);
    if (nearest) this.ring.setPosition(nearestPos.x, nearestPos.y + 12).setDepth(nearestPos.y - 40);
    if (
      nearest &&
      (Phaser.Input.Keyboard.JustDown(this.keys.E) || Phaser.Input.Keyboard.JustDown(this.keys.SPACE))
    ) {
      nearest.action();
    }
  }

  private dustBurst(x: number, y: number, count: number): void {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const dust = this.add.image(x + (i - 1) * 6, y, T.dust.key).setDepth(y - 1).setAlpha(0.8);
      this.tweens.add({
        targets: dust,
        y: y - 8 - i * 3,
        alpha: 0,
        scaleX: 1.5,
        duration: 340,
        onComplete: () => dust.destroy(),
      });
    }
  }

  // ─── World sync (adapter snapshot → queue, windows, cosmetics) ─────────

  private syncWorld(snapshot: WorldSnapshot): void {
    this.syncQueue(snapshot);
    this.syncWindows(snapshot);
    this.syncCosmetics(snapshot);
  }

  private syncQueue(snapshot: WorldSnapshot): void {
    for (const v of this.queueVillagers) v.destroy();
    this.queueVillagers = [];
    this.queueInteractables = [];

    const waiting = AGENT_ROSTER.filter((agent) =>
      snapshot.agents.some((a) => a.id === agent.id && a.state === "awaiting_gate"),
    );
    waiting.forEach((agent, i) => {
      const slot = QUEUE_SLOTS[i % QUEUE_SLOTS.length]!;
      const x = slot[0] * TILE_SIZE + TILE_SIZE / 2;
      const y = slot[1] * TILE_SIZE + TILE_SIZE / 2;
      const villager = new Villager(this, agent.id, x, y, this.reducedMotion);
      villager.showBubble("gold");
      // Pacing in the queue — anxious energy, still adapter-driven.
      villager.patrol([{ x: x + TILE_SIZE, y }], 26);
      this.queueVillagers.push(villager);
      this.queueInteractables.push({
        x,
        y,
        follow: () => ({ x: villager.x, y: villager.y }),
        label: `E — Talk to ${agent.building}`,
        action: () => townEvents.emit("openDialogue", { agentId: agent.id }),
      });
    });
  }

  private syncWindows(snapshot: WorldSnapshot): void {
    const base = WINDOW_GLOW_ALPHA[this.phase];
    for (const light of this.windowLights) {
      const working = snapshot.agents.some(
        (a) => a.id === light.agentId && a.state === "working",
      );
      light.glow.setAlpha(working ? base : 0);
    }
  }

  /** Town XP cosmetics — flowers (L1), banners (L2), fountain sparkle (L3). */
  private syncCosmetics(snapshot: WorldSnapshot): void {
    const level = townLevel(townXp(snapshot.ledger));
    if (level === this.cosmeticsLevel) return;
    this.cosmeticsLevel = level;

    if (level >= 1) {
      const spots: Array<[number, number]> = [
        [25, 17], [34, 18], [25, 22], [34, 22], [27, 15], [32, 15], [28, 24], [31, 24],
      ];
      for (const [tx, ty] of spots) {
        this.add
          .image(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, T.flowers.key)
          .setDepth(ty * TILE_SIZE + 20);
      }
    }
    if (level >= 2) {
      for (const [tx, ty, tint] of [
        [25, 16, 0xb5442c],
        [34, 16, 0x3e6e91],
        [25, 23, 0xd8a62a],
        [34, 23, 0x2e7d5b],
      ] as Array<[number, number, number]>) {
        const banner = this.add.image(tx * TILE_SIZE + 16, ty * TILE_SIZE, T.banner.key);
        banner.setDepth(ty * TILE_SIZE + 32).setTint(tint);
      }
    }
    if (level >= 3 && !this.reducedMotion) {
      const f = PROPS.fountain;
      this.time.addEvent({
        delay: 900,
        loop: true,
        callback: () => {
          const spark = this.add.image(
            (f.tx + 0.4 + Math.random() * 1.2) * TILE_SIZE,
            (f.ty + 0.6) * TILE_SIZE,
            T.sparkle.key,
          );
          spark.setDepth((f.ty + 2) * TILE_SIZE + 1);
          this.tweens.add({
            targets: spark,
            y: spark.y - 20,
            alpha: 0,
            duration: 800,
            onComplete: () => spark.destroy(),
          });
        },
      });
    }
  }

  // ─── Day/night ──────────────────────────────────────────────────────────

  private applyPhase(phase: DayPhase): void {
    this.phase = phase;
    const { color, alpha } = PHASE_OVERLAY[phase];
    this.overlay.setFillStyle(color, alpha);
    if (worldState.snapshot) this.syncWindows(worldState.snapshot);
    this.spawnAmbient(phase);
  }

  private spawnAmbient(phase: DayPhase): void {
    for (const img of this.ambient) img.destroy();
    this.ambient = [];
    if (this.reducedMotion) return;
    const squareCx = 30 * TILE_SIZE;
    const squareCy = 20 * TILE_SIZE;
    if (phase === "night" || phase === "dusk") {
      for (let i = 0; i < 9; i++) {
        const fly = this.add
          .image(squareCx + (i - 4) * 90 + 20, squareCy + ((i * 37) % 160) - 80, T.firefly.key)
          .setDepth(9100)
          .setAlpha(0);
        this.ambient.push(fly);
        this.tweens.add({
          targets: fly,
          x: fly.x + 30 + (i % 3) * 14,
          y: fly.y - 18 - (i % 4) * 8,
          alpha: { from: 0, to: 0.9 },
          duration: 1600 + i * 230,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const leaf = this.add
          .image(squareCx + (i - 2) * 160, squareCy - 200 - i * 60, T.leaf.key)
          .setDepth(9100)
          .setAlpha(0.85);
        this.ambient.push(leaf);
        this.tweens.add({
          targets: leaf,
          x: leaf.x + 90,
          y: leaf.y + 340,
          angle: 200,
          duration: 7000 + i * 900,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }
    }
  }

  private applyPrefs(prefs: TownPrefs): void {
    const lookChanged = prefs.hat !== this.prefs.hat || prefs.shirt !== this.prefs.shirt;
    const rideChanged = prefs.ride !== this.prefs.ride;
    this.prefs = prefs;
    townAudio.setMuted(prefs.muted);
    this.targetZoom = clampZoom(prefs.zoom);
    this.applyPhase(currentPhase(prefs.timeMode));
    if (lookChanged) {
      refreshPlayerCharacter(this, prefs);
      this.player.setTexture(charKey("player"), String(FRAME_INDEX["down-idle"]));
    }
    if (rideChanged) this.syncVehicle();
  }

  /** Spawn/despawn the phone-selected ride next to the player. */
  private syncVehicle(): void {
    this.vehicle?.destroy();
    this.vehicle = null;
    const kind = this.prefs.ride;
    if (kind === "walk") return;
    this.vehicle = this.add.image(
      this.player.x,
      this.player.y + 6,
      kind === "cart" ? T.cart.key : T.segway.key,
    );
    this.vehicle.setScale(kind === "cart" ? 1.3 : 1.15);
    this.vehicle.setDepth(this.player.y - 1);
    this.dustBurst(this.player.x, this.player.y + 10, 3);
    townAudio.play("door");
  }

  // ─── Static world building (unchanged mechanics from UI-B) ─────────────

  private bakeGround() {
    const rt = this.add
      .renderTexture(0, 0, MAP_W * TILE_SIZE, MAP_H * TILE_SIZE)
      .setOrigin(0, 0)
      .setDepth(-10);
    rt.beginDraw();
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const key = isPath(x, y) ? T.path.key : (x + y) % 2 === 0 ? T.grass.key : T.grassDark.key;
        rt.batchDraw(key, x * TILE_SIZE, y * TILE_SIZE);
      }
    }
    rt.endDraw();
  }

  private plantTrees(solids: Phaser.Physics.Arcade.StaticGroup) {
    const spots: Array<readonly [number, number]> = [];
    for (let x = 0; x < MAP_W; x += 2) spots.push([x, 0], [x, MAP_H - 2]);
    for (let y = 2; y < MAP_H - 2; y += 2) spots.push([0, y], [MAP_W - 2, y]);
    spots.push(...TREE_CLUMPS);
    for (const [tx, ty] of spots) {
      const img = solids.create(
        tx * TILE_SIZE + TILE_SIZE / 2,
        ty * TILE_SIZE + TILE_SIZE / 2,
        T.tree.key,
      ) as Phaser.Physics.Arcade.Image;
      img.setDepth(img.y + 16);
      (img.body as Phaser.Physics.Arcade.StaticBody).setSize(24, 18).setOffset(4, 30);
    }
  }

  private placeProps(solids: Phaser.Physics.Arcade.StaticGroup) {
    const f = PROPS.fountain;
    const fountain = solids.create(
      (f.tx + 1) * TILE_SIZE,
      (f.ty + 1) * TILE_SIZE,
      T.fountain.key,
    ) as Phaser.Physics.Arcade.Image;
    fountain.setDepth((f.ty + 2) * TILE_SIZE);

    const b = PROPS.noticeBoard;
    const board = solids.create(
      b.tx * TILE_SIZE + TILE_SIZE / 2,
      b.ty * TILE_SIZE + TILE_SIZE / 2,
      T.board.key,
    ) as Phaser.Physics.Arcade.Image;
    board.setDepth(board.y + 20);
    this.interactables.push({
      x: board.x,
      y: board.y + 20,
      label: "E — Read the notice board",
      action: () => townEvents.emit("openPanel", { kind: "notice" }),
    });

    const m = PROPS.mailbox;
    const mailbox = solids.create(
      m.tx * TILE_SIZE + TILE_SIZE / 2,
      m.ty * TILE_SIZE + TILE_SIZE / 2,
      T.mailbox.key,
    ) as Phaser.Physics.Arcade.Image;
    mailbox.setDepth(mailbox.y + 16);
    this.interactables.push({
      x: mailbox.x,
      y: mailbox.y + 16,
      label: "E — Check the mailbox",
      action: () => townEvents.emit("openPanel", { kind: "mailbox" }),
    });
  }

  private buildBuilding(solids: Phaser.Physics.Arcade.StaticGroup, def: BuildingDef) {
    const rows = def.roofRows + def.wallRows;
    const bottomY = (def.ty + rows) * TILE_SIZE;
    const roofTint = def.kind === "agent-house" ? agentLook(def.key).color : (def.color ?? 0x8a8a8a);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < def.w; col++) {
        const absCol = def.tx + col;
        const x = absCol * TILE_SIZE + TILE_SIZE / 2;
        const y = (def.ty + row) * TILE_SIZE + TILE_SIZE / 2;
        if (row < def.roofRows) {
          this.add.image(x, y, T.roof.key).setDepth(bottomY).setTint(roofTint);
        } else if (row === rows - 1 && def.doorCols.includes(absCol)) {
          this.add.image(x, y, T.door.key).setDepth(bottomY);
        } else {
          this.add.image(x, y, T.wall.key).setDepth(bottomY);
        }
      }
    }

    // Lit windows for agent houses — the across-the-map "working" signal.
    if (def.kind === "agent-house") {
      const wallRowY = (def.ty + def.roofRows) * TILE_SIZE + TILE_SIZE / 2;
      for (const col of [def.tx + 1, def.tx + def.w - 2]) {
        // Above the day/night overlay so lit windows punch through the dark.
        const glow = this.add
          .image(col * TILE_SIZE + TILE_SIZE / 2, wallRowY, T.windowGlow.key)
          .setDepth(9050)
          .setAlpha(0);
        this.windowLights.push({ agentId: def.key, glow });
      }
      const sign = this.add.image(
        (def.tx + def.w - 2) * TILE_SIZE + TILE_SIZE / 2,
        (def.ty + rows) * TILE_SIZE + 8,
        T.sign.key,
      );
      sign.setDepth(bottomY + TILE_SIZE).setTint(agentLook(def.key).color | 0x555555);
    }

    const zone = this.add.zone(
      def.tx * TILE_SIZE + (def.w * TILE_SIZE) / 2,
      (def.ty + 1) * TILE_SIZE + ((rows - 1) * TILE_SIZE) / 2,
      def.w * TILE_SIZE,
      (rows - 1) * TILE_SIZE,
    );
    this.physics.add.existing(zone, true);
    solids.add(zone);

    const doorTx = def.doorCols[0]!;
    const doorCenterX =
      def.doorCols.length > 1
        ? ((def.doorCols[0]! + def.doorCols[def.doorCols.length - 1]!) / 2 + 0.5) * TILE_SIZE
        : doorTx * TILE_SIZE + TILE_SIZE / 2;
    const returnSpawn: RoomSpawn = { tx: doorTx, ty: def.ty + rows };

    this.interactables.push({
      x: doorCenterX,
      y: (def.ty + rows) * TILE_SIZE,
      label: `E — Enter ${def.label}`,
      action: () => {
        townEvents.emit("prompt", null);
        townAudio.play("door");
        if (def.kind === "agent-house") {
          this.scene.start("interior", { agentId: def.key, returnSpawn });
        } else {
          this.scene.start("civic", { buildingId: def.key, returnSpawn });
        }
      },
    });
  }
}
