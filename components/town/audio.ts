/**
 * Procedural WebAudio blips behind a mute toggle — no assets, no network.
 * Starts muted (the spec's non-goal: sound optional); the settings desk
 * flips it. The AudioContext is created lazily on first unmuted play, so
 * autoplay policies never log warnings.
 */

export type SoundKind = "step" | "door" | "blip" | "chime";

class TownAudio {
  private ctx: AudioContext | null = null;
  private muted = true;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  play(kind: SoundKind): void {
    if (this.muted || typeof window === "undefined") return;
    try {
      this.ctx ??= new AudioContext();
      const t = this.ctx.currentTime;
      switch (kind) {
        case "step":
          this.tone(85, 0.035, 0.04, "square", t);
          break;
        case "door":
          this.tone(190, 0.1, 0.08, "triangle", t);
          this.tone(120, 0.1, 0.07, "triangle", t + 0.07);
          break;
        case "blip":
          this.tone(620, 0.03, 0.05, "square", t);
          break;
        case "chime":
          this.tone(660, 0.12, 0.09, "triangle", t);
          this.tone(880, 0.18, 0.09, "triangle", t + 0.1);
          break;
      }
    } catch {
      // audio is strictly cosmetic — never let it break the game
    }
  }

  private tone(freq: number, dur: number, gain: number, type: OscillatorType, at: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  }
}

export const townAudio = new TownAudio();
