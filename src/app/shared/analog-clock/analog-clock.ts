import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

interface Tick {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
}

@Component({
  selector: 'app-analog-clock',
  templateUrl: './analog-clock.html',
  styleUrl: './analog-clock.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnalogClock {
  readonly hour = input.required<number>();
  readonly minute = input.required<number>();
  readonly second = input.required<number>();
  readonly label = input('Relógio analógico');
  readonly size = input<'lg' | 'sm'>('lg');

  readonly ticks: Tick[] = Array.from({ length: 60 }, (_, i) => {
    const angle = (i * 6 * Math.PI) / 180;
    const major = i % 5 === 0;
    const outer = 92;
    const inner = major ? 80 : 86;
    return {
      x1: 100 + outer * Math.sin(angle),
      y1: 100 - outer * Math.cos(angle),
      x2: 100 + inner * Math.sin(angle),
      y2: 100 - inner * Math.cos(angle),
      major,
    };
  });

  readonly numbers = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n, i) => {
    const angle = (i * 30 * Math.PI) / 180;
    return { n, x: 100 + 68 * Math.sin(angle), y: 100 - 68 * Math.cos(angle) };
  });

  readonly hourAngle = computed(
    () => ((this.hour() % 12) + this.minute() / 60 + this.second() / 3600) * 30,
  );
  readonly minuteAngle = computed(() => (this.minute() + this.second() / 60) * 6);
  readonly secondAngle = computed(() => this.second() * 6);
}
