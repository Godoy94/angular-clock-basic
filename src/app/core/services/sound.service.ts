import { Injectable } from '@angular/core';

/** Emite bipes usando a Web Audio API (sem arquivos externos). */
@Injectable({ providedIn: 'root' })
export class SoundService {
  private context: AudioContext | null = null;

  /** Deve ser chamado a partir de uma interação do usuário para liberar o áudio. */
  unlock(): void {
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  beep(frequency = 880, durationMs = 250, delayMs = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delayMs / 1000;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + durationMs / 1000 + 0.05);
    } catch {
      // Áudio indisponível.
    }
  }

  alarmPattern(): void {
    for (let i = 0; i < 4; i++) {
      this.beep(i % 2 === 0 ? 880 : 660, 220, i * 300);
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return null;
    if (!this.context) {
      try {
        this.context = new AudioContext();
      } catch {
        return null;
      }
    }
    return this.context;
  }
}
