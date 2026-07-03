/**
 * One agent-house interior: desk + terminal, the resident villager rendered
 * from the latest adapter snapshot (5-state visual machine), and the exit
 * rug. The villager is *absent* when awaiting_gate — they're queueing at the
 * Gate House, which is the point of the signal.
 */

import * as Phaser from "phaser";
import { TILE_SIZE, TILESET_MANIFEST as T } from "@/lib/command-center/tileset-manifest";
import { rosterAgent } from "@/lib/command-center/roster";
import type { AgentVisualState } from "@/lib/command-center/adapter";
import { townEvents } from "../event-bus";
import { worldState, type WorldSnapshot } from "../world-state";
import { RoomScene, type Interactable, type RoomSpawn } from "./room-scene";
import { Villager } from "./villager";

interface InteriorSceneData {
  agentId: string;
  returnSpawn: RoomSpawn;
}

export class InteriorScene extends RoomScene {
  private sceneData!: InteriorSceneData;
  private villager: Villager | null = null;
  private villagerState: AgentVisualState | "absent" | null = null;
  private talkInteractable: Interactable | null = null;

  constructor() {
    super("interior");
  }

  init(data: InteriorSceneData) {
    this.sceneData = data;
  }

  create() {
    this.setReturnSpawn(this.sceneData.returnSpawn);
    this.setupRoom(12, 10);
    const entry = rosterAgent(this.sceneData.agentId);

    // Desk + terminal, top-center (terminal offset right so the working
    // villager can sit behind the keyboard).
    const deskX = this.roomW / 2;
    const deskY = 2 * TILE_SIZE + 16;
    this.add.image(deskX, deskY, T.desk.key).setDepth(deskY + 16);
    this.add.image(deskX + 16, deskY - 18, T.terminal.key).setDepth(deskY + 17);
    this.addSolid(deskX - 32, deskY - 12, 64, 28);

    this.interactables.push({
      x: deskX,
      y: deskY + 20,
      label: `E — Read ${entry.building}'s terminal`,
      action: () =>
        townEvents.emit("openPanel", { kind: "terminal", agentId: this.sceneData.agentId }),
    });

    this.villagerState = null;
    const unsub = worldState.subscribe((snapshot) => this.syncVillager(snapshot));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsub();
      this.villager?.destroy();
      this.villager = null;
      this.villagerState = null;
      this.talkInteractable = null;
    });
  }

  private syncVillager(snapshot: WorldSnapshot): void {
    const status = snapshot.agents.find((a) => a.id === this.sceneData.agentId);
    const state: AgentVisualState | "absent" =
      !status || status.state === "awaiting_gate" ? "absent" : status.state;
    if (state === this.villagerState) return;
    this.villagerState = state;

    this.villager?.destroy();
    this.villager = null;
    if (this.talkInteractable) {
      this.interactables = this.interactables.filter((it) => it !== this.talkInteractable);
      this.talkInteractable = null;
    }
    if (state === "absent") return; // off queueing at the Gate House

    const entry = rosterAgent(this.sceneData.agentId);
    const deskX = this.roomW / 2;
    const deskY = 2 * TILE_SIZE + 16;
    const villager = new Villager(this, this.sceneData.agentId, 0, 0, this.reducedMotion);

    switch (state) {
      case "working":
        // Typing at the keyboard, behind the desk — desk occludes the legs.
        villager.container.setPosition(deskX - 14, deskY - 14);
        villager.setPose("typing");
        villager.showBubble("dots");
        break;
      case "blocked": {
        const x = 3 * TILE_SIZE + 16;
        const y = 5 * TILE_SIZE;
        this.add.image(x, y + 10, T.chair.key).setDepth(y - 1);
        villager.container.setPosition(x, y);
        villager.setPose("crossed");
        villager.showBubble("red");
        break;
      }
      case "done_recently":
      case "idle": {
        villager.container.setPosition(4 * TILE_SIZE, 6.5 * TILE_SIZE);
        if (state === "done_recently") villager.victoryHop();
        villager.patrol([
          { x: 8.5 * TILE_SIZE, y: 6.5 * TILE_SIZE },
          { x: 8.5 * TILE_SIZE, y: 4.5 * TILE_SIZE },
        ]);
        break;
      }
    }
    villager.container.setDepth(villager.y);
    this.villager = villager;

    this.talkInteractable = {
      x: villager.x,
      y: villager.y,
      follow: () => ({ x: villager.x, y: villager.y }),
      label: `E — Talk to ${entry.building}`,
      action: () => townEvents.emit("openDialogue", { agentId: this.sceneData.agentId }),
    };
    this.interactables.push(this.talkInteractable);
  }
}
