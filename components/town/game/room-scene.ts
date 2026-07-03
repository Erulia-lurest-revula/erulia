/**
 * Shared base for all interior scenes: bakes a floor/wall room with an exit
 * rug, spawns the player, parks the camera, and runs the movement +
 * interaction-prompt loop. Subclasses add furniture, villagers, and
 * interactables on top.
 */

import * as Phaser from "phaser";
import { TILE_SIZE, TILESET_MANIFEST as T } from "@/lib/command-center/tileset-manifest";
import { isReducedMotion, loadPrefs } from "@/lib/command-center/prefs";
import { townEvents } from "../event-bus";
import { townAudio } from "../audio";
import { generateTextures } from "./textures";
import { charKey, ensureAllCharacters, FRAME_INDEX } from "./characters";

const SPEED = 185;
const INTERACT_RANGE = 56;

export interface Interactable {
  x: number;
  y: number;
  label: string;
  action: () => void;
  /** Live position override (e.g. a patrolling villager). */
  follow?: () => { x: number; y: number };
}

export interface RoomSpawn {
  tx: number;
  ty: number;
}

type KeyMap = Record<
  "W" | "A" | "S" | "D" | "E" | "SPACE" | "UP" | "DOWN" | "LEFT" | "RIGHT",
  Phaser.Input.Keyboard.Key
>;

export abstract class RoomScene extends Phaser.Scene {
  protected player!: Phaser.Physics.Arcade.Sprite;
  protected interactables: Interactable[] = [];
  protected solids!: Phaser.Physics.Arcade.StaticGroup;
  protected reducedMotion = false;
  protected roomW = 0;
  protected roomH = 0;
  private keys!: KeyMap;
  private activePrompt: string | null = null;
  private uiOpen = false;
  private returnSpawn: RoomSpawn = { tx: 30, ty: 22 };

  protected setReturnSpawn(spawn: RoomSpawn): void {
    this.returnSpawn = spawn;
  }

  protected facing = new Phaser.Math.Vector2(0, -1);

  /** Builds the room shell. Call first in create(). */
  protected setupRoom(tilesW: number, tilesH: number): void {
    generateTextures(this);
    ensureAllCharacters(this, loadPrefs(window.localStorage));
    this.interactables = [];
    this.activePrompt = null;
    this.uiOpen = false;
    this.reducedMotion = isReducedMotion(loadPrefs(window.localStorage));

    const unsub = townEvents.on("panelOpen", (open) => {
      this.uiOpen = open;
    });
    const unsubShake = townEvents.on("shake", () => {
      if (!this.reducedMotion) this.cameras.main.shake(180, 0.005);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsub();
      unsubShake();
    });

    this.roomW = tilesW * TILE_SIZE;
    this.roomH = tilesH * TILE_SIZE;
    const rugLeft = Math.floor(tilesW / 2) - 1;

    const rt = this.add.renderTexture(0, 0, this.roomW, this.roomH).setOrigin(0, 0).setDepth(-10);
    rt.beginDraw();
    for (let y = 0; y < tilesH; y++) {
      for (let x = 0; x < tilesW; x++) {
        const isWall = x === 0 || y === 0 || x === tilesW - 1 || y === tilesH - 1;
        rt.batchDraw(isWall ? T.wallInterior.key : T.floor.key, x * TILE_SIZE, y * TILE_SIZE);
      }
    }
    rt.batchDraw(T.rug.key, rugLeft * TILE_SIZE, (tilesH - 1) * TILE_SIZE);
    rt.batchDraw(T.rug.key, (rugLeft + 1) * TILE_SIZE, (tilesH - 1) * TILE_SIZE);
    rt.endDraw();

    this.solids = this.physics.add.staticGroup();
    this.addSolid(0, 0, this.roomW, TILE_SIZE);
    this.addSolid(0, this.roomH - TILE_SIZE, this.roomW, TILE_SIZE);
    this.addSolid(0, TILE_SIZE, TILE_SIZE, this.roomH - 2 * TILE_SIZE);
    this.addSolid(this.roomW - TILE_SIZE, TILE_SIZE, TILE_SIZE, this.roomH - 2 * TILE_SIZE);

    this.interactables.push({
      x: (rugLeft + 1) * TILE_SIZE,
      y: (tilesH - 1) * TILE_SIZE + 8,
      label: "E — Leave",
      action: () => {
        townEvents.emit("prompt", null);
        townAudio.play("door");
        this.scene.start("town", { spawn: this.returnSpawn });
      },
    });

    this.player = this.physics.add.sprite(
      this.roomW / 2,
      this.roomH - 2.5 * TILE_SIZE,
      charKey("player"),
      String(FRAME_INDEX["up-idle"]),
    );
    this.player.setOrigin(0.5, 0.78);
    this.player.body!.setSize(24, 16);
    this.player.body!.setOffset(12, 46);
    this.physics.world.setBounds(0, 0, this.roomW, this.roomH);
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, this.solids);

    const cam = this.cameras.main;
    cam.setZoom(2);
    cam.setRoundPixels(true);
    cam.centerOn(this.roomW / 2, this.roomH / 2);

    this.keys = this.input.keyboard!.addKeys("W,A,S,D,E,SPACE,UP,DOWN,LEFT,RIGHT") as KeyMap;
  }

  protected addSolid(x: number, y: number, w: number, h: number): void {
    const zone = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.physics.add.existing(zone, true);
    this.solids.add(zone);
  }

  update(): void {
    if (this.uiOpen) {
      this.player.setVelocity(0, 0);
      this.player.stop();
      return;
    }
    const k = this.keys;
    const vx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const vy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(vx, vy);
    body.velocity.normalize().scale(SPEED);
    const key = charKey("player");
    if (vx !== 0 || vy !== 0) {
      this.facing.set(vx, vy).normalize();
      if (Math.abs(vx) >= Math.abs(vy)) {
        this.playIfNot(`${key}-walk-side`);
        this.player.setFlipX(vx < 0);
      } else {
        this.playIfNot(vy < 0 ? `${key}-walk-up` : `${key}-walk-down`);
        this.player.setFlipX(false);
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

    // Facing-direction interact priority (same scoring as the town).
    let nearest: Interactable | null = null;
    let bestScore = Number.POSITIVE_INFINITY;
    const px = this.player.x;
    const py = this.player.y + 12;
    for (const it of this.interactables) {
      const pos = it.follow ? it.follow() : it;
      const d = Phaser.Math.Distance.Between(px, py, pos.x, pos.y);
      if (d > INTERACT_RANGE + 14) continue;
      const dot =
        d > 0.01 ? ((pos.x - px) / d) * this.facing.x + ((pos.y - py) / d) * this.facing.y : 1;
      const score = d - 44 * Math.max(0, dot);
      if (score < bestScore && d <= INTERACT_RANGE + (dot > 0.6 ? 14 : 0)) {
        bestScore = score;
        nearest = it;
      }
    }
    const label = nearest?.label ?? null;
    if (label !== this.activePrompt) {
      this.activePrompt = label;
      townEvents.emit("prompt", label);
    }
    if (nearest && (Phaser.Input.Keyboard.JustDown(k.E) || Phaser.Input.Keyboard.JustDown(k.SPACE))) {
      nearest.action();
    }
  }

  private playIfNot(animKey: string): void {
    if (this.player.anims.currentAnim?.key !== animKey || !this.player.anims.isPlaying) {
      this.player.play(animKey);
    }
  }
}
