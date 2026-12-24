import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Lap } from '../../core/models/clock.models';
import { formatDuration } from '../../core/utils/time.utils';

@Component({
  selector: 'app-stopwatch-page',
  templateUrl: './stopwatch-page.html',
  styleUrl: './stopwatch-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StopwatchPage {
  private readonly runningSignal = signal(false);
  private readonly elapsedSignal = signal(0);
  private readonly lapsSignal = signal<Lap[]>([]);
  private startedAt = 0;
  private accumulated = 0;
  private intervalId: ReturnType<typeof setInterval> | null = null;

  readonly running = this.runningSignal.asReadonly();
  readonly elapsed = this.elapsedSignal.asReadonly();
  readonly laps = this.lapsSignal.asReadonly();

  protected readonly display = computed(() => formatDuration(this.elapsedSignal()));
  protected readonly hasStarted = computed(() => this.elapsedSignal() > 0 || this.runningSignal());

  protected readonly lapsView = computed(() => {
    const laps = this.lapsSignal();
    const times = laps.map((l) => l.lapMs);
    const best = laps.length > 1 ? Math.min(...times) : null;
    const worst = laps.length > 1 ? Math.max(...times) : null;
    return [...laps].reverse().map((lap) => ({
      ...lap,
      lapText: formatDuration(lap.lapMs),
      totalText: formatDuration(lap.totalMs),
      best: best !== null && lap.lapMs === best,
      worst: worst !== null && lap.lapMs === worst && best !== worst,
    }));
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopTicking());
  }

  start(): void {
    if (this.runningSignal()) return;
    this.startedAt = performance.now();
    this.runningSignal.set(true);
    this.intervalId = setInterval(() => this.tick(), 31);
  }

  pause(): void {
    if (!this.runningSignal()) return;
    this.accumulated += performance.now() - this.startedAt;
    this.elapsedSignal.set(this.accumulated);
    this.runningSignal.set(false);
    this.stopTicking();
  }

  toggle(): void {
    if (this.runningSignal()) {
      this.pause();
    } else {
      this.start();
    }
  }

  reset(): void {
    this.stopTicking();
    this.runningSignal.set(false);
    this.accumulated = 0;
    this.elapsedSignal.set(0);
    this.lapsSignal.set([]);
  }

  lap(): void {
    if (!this.runningSignal()) return;
    this.tick();
    const total = this.elapsedSignal();
    const laps = this.lapsSignal();
    const previousTotal = laps.length ? laps[laps.length - 1].totalMs : 0;
    this.lapsSignal.set([...laps, { index: laps.length + 1, lapMs: total - previousTotal, totalMs: total }]);
  }

  private tick(): void {
    if (!this.runningSignal()) return;
    this.elapsedSignal.set(this.accumulated + performance.now() - this.startedAt);
  }

  private stopTicking(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}
