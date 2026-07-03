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

export type CivicId = "town-hall" | "gate-house" | "archive-hall" | "player-house" | "hq";

/** HQ coffee-corner spots (idle agents) and gym spots (real self-improvement). */
const COFFEE_SPOTS: ReadonlyArray<readonly [number, number]> = [
  [4, 6.2], [5.5, 7.4], [3.2, 8.2], [6, 9],
];
const GYM_SPOTS: ReadonlyArray<readonly [number, number]> = [
  [13.5, 7], [15.2, 8.4],
];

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
      case "hq":
        this.buildHq();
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

  /**
   * Headquarters: planning board, founder's outbox desk, coffee corner
   * (idle agents between runs) and the gym (agents whose CURRENT run is
   * self-improvement — Archive skill synthesis, Watchtower re-balancing).
   * Nothing here simulates activity; every villager mirrors the snapshot.
   */
  private buildHq(): void {
    this.setupRoom(18, 12);

    // Planning board — two board panels on the north wall, top-left.
    this.add.image(3.5 * TILE_SIZE, TILE_SIZE + 8, T.board.key).setDepth(2 * TILE_SIZE);
    this.add.image(5 * TILE_SIZE, TILE_SIZE + 8, T.board.key).setDepth(2 * TILE_SIZE);
    this.interactables.push({
      x: 4.2 * TILE_SIZE,
      y: 2 * TILE_SIZE + 8,
      label: "E — Open the planning board",
      action: () => townEvents.emit("openPanel", { kind: "planning" }),
    });

    // Founder's desk + outbox, top-right.
    const deskX = 13.5 * TILE_SIZE;
    const deskY = 2 * TILE_SIZE + 16;
    this.add.image(deskX, deskY, T.desk.key).setDepth(deskY + 16);
    this.add.image(deskX + 18, deskY - 12, T.papers.key).setDepth(deskY + 17);
    this.add.image(deskX - 16, deskY - 18, T.terminal.key).setDepth(deskY + 17);
    this.addSolid(deskX - 32, deskY - 12, 64, 28);
    this.interactables.push({
      x: deskX,
      y: deskY + 20,
      label: "E — Open your outbox",
      action: () => townEvents.emit("openPanel", { kind: "outbox" }),
    });

    // Coffee corner, west wall.
    const coffeeX = 1.5 * TILE_SIZE + 4;
    const coffeeY = 6 * TILE_SIZE;
    this.add.image(coffeeX, coffeeY, T.coffeeMachine.key).setDepth(coffeeY + 22);
    this.addSolid(TILE_SIZE, coffeeY - 16, 28, 36);

    // Gym, east wall.
    const gymX = 16 * TILE_SIZE;
    const gymY = 6.5 * TILE_SIZE;
    this.add.image(gymX, gymY, T.gymRack.key).setDepth(gymY + 20);
    this.addSolid(15.3 * TILE_SIZE, gymY - 16, 44, 36);

    // Office plants.
    for (const [tx, ty] of [[1.5, 2], [16.5, 2], [9, 10.5]] as const) {
      this.add.image(tx * TILE_SIZE, ty * TILE_SIZE, T.plant.key).setDepth(ty * TILE_SIZE + 18);
    }

    const unsub = worldState.subscribe((snapshot) => this.syncHq(snapshot));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsub);
  }

  private syncHq(snapshot: WorldSnapshot): void {
    for (const v of this.villagers) v.destroy();
    this.interactables = this.interactables.filter(
      (it) => !this.villagerInteractables.includes(it),
    );
    this.villagers = [];
    this.villagerInteractables = [];

    const place = (agentId: string, tx: number, ty: number, bubble: "dots" | null) => {
      const x = tx * TILE_SIZE;
      const y = ty * TILE_SIZE;
      const villager = new Villager(this, agentId, x, y, this.reducedMotion);
      villager.container.setDepth(y);
      if (bubble) {
        villager.setPose("typing");
        villager.showBubble(bubble);
      }
      this.villagers.push(villager);
      const entry = AGENT_ROSTER.find((a) => a.id === agentId)!;
      const talk: Interactable = {
        x,
        y,
        label: `E — Talk to ${entry.building}`,
        action: () => townEvents.emit("openDialogue", { agentId }),
      };
      this.villagerInteractables.push(talk);
      this.interactables.push(talk);
    };

    // Coffee corner: idle agents, between runs. Honest — idle means idle.
    const idle = AGENT_ROSTER.filter((agent) =>
      snapshot.agents.some((a) => a.id === agent.id && a.state === "idle"),
    );
    idle.slice(0, COFFEE_SPOTS.length).forEach((agent, i) => {
      const [tx, ty] = COFFEE_SPOTS[i]!;
      place(agent.id, tx, ty, null);
    });

    // Gym: only when the agent's REAL current work is self-improvement.
    const training = ["archive", "watchtower"].filter((id) =>
      snapshot.agents.some((a) => a.id === id && a.state === "working"),
    );
    training.slice(0, GYM_SPOTS.length).forEach((agentId, i) => {
      const [tx, ty] = GYM_SPOTS[i]!;
      place(agentId, tx, ty, "dots");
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
