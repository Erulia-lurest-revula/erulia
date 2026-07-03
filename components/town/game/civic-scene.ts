/**
 * The four civic interiors, parameterized by building id:
 *  - town-hall: long table, all 10 roster villagers seated with state
 *    bubbles, briefing interactable
 *  - gate-house: approval desk with pending gates as document stacks
 *  - archive-hall: bookshelves, history interactable
 *  - player-house: bed + settings desk
 * Panels themselves are React overlays (full flows land at Gate UI-C).
 */

import * as Phaser from "phaser";
import { TILE_SIZE, TILESET_MANIFEST as T } from "@/lib/command-center/tileset-manifest";
import { AGENT_ROSTER } from "@/lib/command-center/roster";
import { townEvents } from "../event-bus";
import { worldState, type WorldSnapshot } from "../world-state";
import { RoomScene, type Interactable, type RoomSpawn } from "./room-scene";
import { Villager } from "./villager";

export type CivicId = "town-hall" | "gate-house" | "archive-hall" | "player-house";

/**
 * Town-hall seating: 5 above the table, 5 below. The south row leaves
 * columns 6–8 clear so the briefing spot at the table's south center is
 * always approachable (UI-B Flag 1 fix — no more table pinning).
 */
const SEATS: ReadonlyArray<readonly [number, number]> = [
  [3, 3], [5, 3], [7, 3], [9, 3], [11, 3],
  [3, 5.6], [5, 5.6], [9, 5.6], [11, 5.6], [13, 5.6],
];

interface CivicSceneData {
  buildingId: CivicId;
  returnSpawn: RoomSpawn;
}

export class CivicScene extends RoomScene {
  private sceneData!: CivicSceneData;
  private villagers: Villager[] = [];
  private villagerInteractables: Interactable[] = [];
  private paperStacks: Phaser.GameObjects.Image[] = [];

  constructor() {
    super("civic");
  }

  init(data: CivicSceneData) {
    this.sceneData = data;
  }

  create() {
    this.setReturnSpawn(this.sceneData.returnSpawn);
    this.villagers = [];
    this.villagerInteractables = [];
    this.paperStacks = [];

    switch (this.sceneData.buildingId) {
      case "town-hall":
        this.buildTownHall();
        break;
      case "gate-house":
        this.buildGateHouse();
        break;
      case "archive-hall":
        this.buildArchive();
        break;
      case "player-house":
        this.buildPlayerHouse();
        break;
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const v of this.villagers) v.destroy();
      this.villagers = [];
      this.villagerInteractables = [];
      this.paperStacks = [];
    });
  }

  /** All 10 agents around the long table, bubbles mirroring live state. */
  private buildTownHall(): void {
    this.setupRoom(16, 10);
    const tableY = 4 * TILE_SIZE + 16;
    for (let tx = 3; tx <= 12; tx++) {
      this.add.image(tx * TILE_SIZE + 16, tableY, T.table.key).setDepth(tableY + 8);
    }
    this.addSolid(3 * TILE_SIZE, 4 * TILE_SIZE, 10 * TILE_SIZE, TILE_SIZE);

    for (const [tx, ty] of SEATS) {
      const y = ty * TILE_SIZE;
      this.add.image(tx * TILE_SIZE + 16, y + 12, T.chair.key).setDepth(y - 1);
    }

    this.interactables.push({
      x: 7 * TILE_SIZE + 16,
      y: 5 * TILE_SIZE,
      label: "E — Open the briefing",
      action: () => townEvents.emit("openPanel", { kind: "briefing" }),
    });

    const unsub = worldState.subscribe((snapshot) => this.syncTownHall(snapshot));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsub);
  }

  private syncTownHall(snapshot: WorldSnapshot): void {
    for (const v of this.villagers) v.destroy();
    this.interactables = this.interactables.filter(
      (it) => !this.villagerInteractables.includes(it),
    );
    this.villagers = [];
    this.villagerInteractables = [];

    AGENT_ROSTER.forEach((agent, i) => {
      const [tx, ty] = SEATS[i]!;
      const x = tx * TILE_SIZE + 16;
      const y = ty * TILE_SIZE;
      const villager = new Villager(this, agent.id, x, y, this.reducedMotion);
      villager.container.setDepth(y);
      // South row sits with their backs to the camera, facing the table.
      if (i >= 5) villager.setPose("stand-up");
      const status = snapshot.agents.find((a) => a.id === agent.id);
      switch (status?.state) {
        case "working":
          villager.showBubble("dots");
          break;
        case "blocked":
          villager.setPose("crossed");
          villager.showBubble("red");
          break;
        case "awaiting_gate":
          villager.showBubble("gold");
          break;
        case "done_recently":
          villager.sparkleBurst();
          break;
      }
      this.villagers.push(villager);
      const talk: Interactable = {
        x,
        y,
        label: `E — Talk to ${agent.building}`,
        action: () => townEvents.emit("openDialogue", { agentId: agent.id }),
      };
      this.villagerInteractables.push(talk);
      this.interactables.push(talk);
    });
  }

  /** Approval desk; pending gates rendered as document stacks on it. */
  private buildGateHouse(): void {
    this.setupRoom(12, 10);
    const deskY = 3 * TILE_SIZE;
    for (const cx of [4, 6, 8]) {
      this.add.image(cx * TILE_SIZE, deskY, T.desk.key).setDepth(deskY + 16);
    }
    this.addSolid(3 * TILE_SIZE, deskY - 12, 6 * TILE_SIZE, 28);

    this.interactables.push({
      x: 6 * TILE_SIZE,
      y: deskY + 24,
      label: "E — Review the gate queue",
      action: () => townEvents.emit("openPanel", { kind: "gates" }),
    });

    const unsub = worldState.subscribe((snapshot) => this.syncGateDesk(snapshot));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsub);
  }

  private syncGateDesk(snapshot: WorldSnapshot): void {
    for (const stack of this.paperStacks) stack.destroy();
    this.paperStacks = [];
    const deskY = 3 * TILE_SIZE;
    const slots = [4, 6, 8];
    snapshot.pendingGates.slice(0, slots.length).forEach((_gate, i) => {
      const img = this.add.image(slots[i]! * TILE_SIZE, deskY - 12, T.papers.key);
      img.setDepth(deskY + 17);
      this.paperStacks.push(img);
    });
  }

  private buildArchive(): void {
    this.setupRoom(12, 10);
    for (let tx = 2; tx <= 9; tx++) {
      const x = tx * TILE_SIZE + 16;
      this.add.image(x, TILE_SIZE + 24, T.bookshelf.key).setDepth(2 * TILE_SIZE);
    }
    this.addSolid(2 * TILE_SIZE, TILE_SIZE, 8 * TILE_SIZE, TILE_SIZE + 16);

    this.interactables.push({
      x: 6 * TILE_SIZE,
      y: 2 * TILE_SIZE + 24,
      label: "E — Search the archive",
      action: () => townEvents.emit("openPanel", { kind: "ledger" }),
    });
  }

  private buildPlayerHouse(): void {
    this.setupRoom(12, 10);
    // Bed, top-left.
    const bedX = 2 * TILE_SIZE + 16;
    const bedY = 2.5 * TILE_SIZE;
    this.add.image(bedX, bedY, T.bed.key).setDepth(bedY + 24);
    this.addSolid(2 * TILE_SIZE, 2 * TILE_SIZE, TILE_SIZE, 2 * TILE_SIZE);
    // Settings desk, top-right.
    const deskX = 8.5 * TILE_SIZE;
    const deskY = 2 * TILE_SIZE + 16;
    this.add.image(deskX, deskY, T.desk.key).setDepth(deskY + 16);
    this.add.image(deskX, deskY - 18, T.terminal.key).setDepth(deskY + 17);
    this.addSolid(deskX - 32, deskY - 12, 64, 28);

    this.interactables.push({
      x: deskX,
      y: deskY + 20,
      label: "E — Adjust settings",
      action: () => townEvents.emit("openPanel", { kind: "settings" }),
    });
  }
}
