/**
 * A roster villager as a visual entity: character-v2 sprite + state bubble,
 * with personality poses per visual state (typing, arms crossed, pacing,
 * victory hop, idle wander + breathing). Purely presentational — state
 * always comes from an adapter snapshot, never local simulation.
 */

import * as Phaser from "phaser";
import { TILESET_MANIFEST as T } from "@/lib/command-center/tileset-manifest";
import { charKey, FRAME_INDEX } from "./characters";

export type BubbleKind = "dots" | "gold" | "red";

const BUBBLE_TEXTURE: Record<BubbleKind, string> = {
  dots: T.bubbleDots.key,
  gold: T.bubbleGold.key,
  red: T.bubbleRed.key,
};

export class Villager {
  readonly container: Phaser.GameObjects.Container;
  readonly sprite: Phaser.GameObjects.Sprite;
  private bubble: Phaser.GameObjects.Image | null = null;
  private tweens: Array<Phaser.Tweens.Tween | Phaser.Tweens.TweenChain> = [];

  constructor(
    private readonly scene: Phaser.Scene,
    readonly agentId: string,
    x: number,
    y: number,
    private readonly reducedMotion: boolean,
  ) {
    this.sprite = scene.add.sprite(0, 0, charKey(agentId), String(FRAME_INDEX["down-idle"]));
    this.sprite.setOrigin(0.5, 0.78); // anchor near the feet
    this.container = scene.add.container(x, y, [this.sprite]);
    this.container.setDepth(y);
    this.breathe();
  }

  get x(): number {
    return this.container.x;
  }

  get y(): number {
    return this.container.y;
  }

  /** Subtle idle breathing bob. */
  private breathe(): void {
    if (this.reducedMotion) return;
    this.tweens.push(
      this.scene.tweens.add({
        targets: this.sprite,
        scaleY: 1.02,
        y: -1,
        duration: 1100 + (this.agentId.length % 4) * 90, // desynced per agent
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      }),
    );
  }

  setPose(pose: "stand" | "typing" | "crossed" | "stand-up"): void {
    const key = charKey(this.agentId);
    this.sprite.stop();
    switch (pose) {
      case "typing":
        this.sprite.play(`${key}-type`);
        break;
      case "crossed":
        this.sprite.setFrame(String(FRAME_INDEX.crossed));
        break;
      case "stand-up":
        this.sprite.setFrame(String(FRAME_INDEX["up-idle"]));
        break;
      default:
        this.sprite.setFrame(String(FRAME_INDEX["down-idle"]));
    }
  }

  showBubble(kind: BubbleKind): void {
    this.clearBubble();
    this.bubble = this.scene.add.image(4, -58, BUBBLE_TEXTURE[kind]);
    this.container.add(this.bubble);
    if (!this.reducedMotion) {
      this.tweens.push(
        this.scene.tweens.add({
          targets: this.bubble,
          y: -63,
          duration: 700,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        }),
      );
    }
  }

  clearBubble(): void {
    this.bubble?.destroy();
    this.bubble = null;
  }

  /**
   * Loops through points (pixel coords) with a real walk cycle — direction
   * anims + flip chosen from movement delta. Under reduced motion the
   * villager stands still instead.
   */
  patrol(points: Array<{ x: number; y: number }>, speed = 46): void {
    if (this.reducedMotion || points.length === 0) return;
    const key = charKey(this.agentId);
    let prev = { x: this.container.x, y: this.container.y };
    const steps = [...points, { x: prev.x, y: prev.y }].map((p) => {
      const duration =
        (Phaser.Math.Distance.Between(prev.x, prev.y, p.x, p.y) / speed) * 1000 + 200;
      prev = p;
      return { x: p.x, y: p.y, duration, delay: 700 };
    });
    let lastX = this.container.x;
    let lastY = this.container.y;
    this.tweens.push(
      this.scene.tweens.chain({
        targets: this.container,
        tweens: steps,
        loop: -1,
        onUpdate: () => {
          const dx = this.container.x - lastX;
          const dy = this.container.y - lastY;
          lastX = this.container.x;
          lastY = this.container.y;
          this.container.setDepth(this.container.y);
          const moving = Math.abs(dx) + Math.abs(dy) > 0.05;
          if (!moving) {
            this.sprite.stop();
            this.sprite.setFrame(String(FRAME_INDEX["down-idle"]));
            return;
          }
          if (Math.abs(dx) > Math.abs(dy)) {
            this.playIfNot(`${key}-walk-side`);
            this.sprite.setFlipX(dx < 0);
          } else {
            this.playIfNot(dy < 0 ? `${key}-walk-up` : `${key}-walk-down`);
            this.sprite.setFlipX(false);
          }
        },
      }),
    );
  }

  private playIfNot(animKey: string): void {
    if (this.sprite.anims.currentAnim?.key !== animKey || !this.sprite.anims.isPlaying) {
      this.sprite.play(animKey);
    }
  }

  /** Two quick celebration hops + a sparkle burst (done_recently). */
  victoryHop(): void {
    this.sparkleBurst();
    if (this.reducedMotion) return;
    this.tweens.push(
      this.scene.tweens.add({
        targets: this.sprite,
        y: -12,
        duration: 190,
        yoyo: true,
        repeat: 1,
        ease: "Quad.easeOut",
      }),
    );
  }

  sparkleBurst(): void {
    if (this.reducedMotion) return;
    for (let i = 0; i < 5; i++) {
      const spark = this.scene.add.image(
        this.container.x + [-18, 14, -8, 20, 2][i]!,
        this.container.y - [52, 46, 20, 12, 66][i]!,
        T.sparkle.key,
      );
      spark.setDepth(this.container.y + 2);
      this.scene.tweens.add({
        targets: spark,
        y: spark.y - 16,
        alpha: 0,
        delay: i * 140,
        duration: 850,
        onComplete: () => spark.destroy(),
      });
    }
  }

  destroy(): void {
    for (const tween of this.tweens) tween.destroy();
    this.tweens = [];
    this.container.destroy();
  }
}
