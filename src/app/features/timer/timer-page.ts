import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SoundService } from '../../core/services/sound.service';
import { formatDuration, pad2 } from '../../core/utils/time.utils';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

interface Preset {
  label: string;
  seconds: number;
}

@Component({
  selector: 'app-timer-page',
  imports: [ReactiveFormsModule],
  templateUrl: './timer-page.html',
  styleUrl: './timer-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimerPage {
  private readonly sound = inject(SoundService);
  private readonly fb = inject(FormBuilder);

  protected readonly presets: Preset[] = [
    { label: '1 min', seconds: 60 },
    { label: '3 min', seconds: 180 },
    { label: '5 min', seconds: 300 },
    { label: '10 min', seconds: 600 },
    { label: '15 min', seconds: 900 },
    { label: '25 min (Pomodoro)', seconds: 1500 },
    { label: '30 min', seconds: 1800 },
    { label: '1 hora', seconds: 3600 },
  ];

  protected readonly form = this.fb.nonNullable.group({
    hours: [0, [Validators.required, Validators.min(0), Validators.max(23)]],
    minutes: [5, [Validators.required, Validators.min(0), Validators.max(59)]],
    seconds: [0, [Validators.required, Validators.min(0), Validators.max(59)]],
  });

  private readonly statusSignal = signal<TimerStatus>('idle');
  private readonly remainingSignal = signal(0);
  private readonly totalSignal = signal(0);
  private endsAt = 0;
  private intervalId: ReturnType<typeof setInterval> | null = null;

  readonly status = this.statusSignal.asReadonly();
  readonly remaining = this.remainingSignal.asReadonly();

  protected readonly display = computed(() => {
    const ms = Math.ceil(this.remainingSignal() / 1000) * 1000;
    return formatDuration(ms, false);
  });

  protected readonly progress = computed(() => {
    const total = this.totalSignal();
    if (total <= 0) return 0;
    return Math.min(1, Math.max(0, 1 - this.remainingSignal() / total));
  });

  protected readonly dashOffset = computed(() => 2 * Math.PI * 90 * (1 - this.progress()));
  protected readonly circumference = 2 * Math.PI * 90;

  protected readonly statusLabel = computed(() => {
    switch (this.statusSignal()) {
      case 'running':
        return 'Contagem em andamento';
      case 'paused':
        return 'Pausado';
      case 'finished':
        return 'Tempo esgotado!';
      default:
        return 'Escolha um tempo para começar';
    }
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopTicking());
  }

  applyPreset(seconds: number): void {
    this.form.setValue({
      hours: Math.floor(seconds / 3600),
      minutes: Math.floor((seconds % 3600) / 60),
      seconds: seconds % 60,
    });
    this.startFromForm();
  }

  startFromForm(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { hours, minutes, seconds } = this.form.getRawValue();
    const total = (Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)) * 1000;
    if (total <= 0) {
      this.form.setErrors({ zero: true });
      return;
    }
    this.sound.unlock();
    this.totalSignal.set(total);
    this.remainingSignal.set(total);
    this.resume();
  }

  resume(): void {
    if (this.statusSignal() === 'running' || this.remainingSignal() <= 0) return;
    this.endsAt = Date.now() + this.remainingSignal();
    this.statusSignal.set('running');
    this.intervalId = setInterval(() => this.tick(), 100);
  }

  pause(): void {
    if (this.statusSignal() !== 'running') return;
    this.tick();
    this.stopTicking();
    if (this.statusSignal() === 'running') this.statusSignal.set('paused');
  }

  reset(): void {
    this.stopTicking();
    this.statusSignal.set('idle');
    this.remainingSignal.set(0);
    this.totalSignal.set(0);
  }

  addMinute(): void {
    if (this.statusSignal() === 'idle') return;
    this.remainingSignal.update((r) => r + 60000);
    this.totalSignal.update((t) => t + 60000);
    if (this.statusSignal() === 'running') this.endsAt += 60000;
    if (this.statusSignal() === 'finished') this.statusSignal.set('paused');
  }

  private tick(): void {
    if (this.statusSignal() !== 'running') return;
    const remaining = this.endsAt - Date.now();
    if (remaining <= 0) {
      this.remainingSignal.set(0);
      this.statusSignal.set('finished');
      this.stopTicking();
      this.sound.alarmPattern();
      return;
    }
    this.remainingSignal.set(remaining);
  }

  private stopTicking(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  protected pad = pad2;
}
