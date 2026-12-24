import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { ClockTickerService } from '../../core/services/clock-ticker.service';
import { PreferencesService } from '../../core/services/preferences.service';
import { WorldClocksService } from '../../core/services/world-clocks.service';
import { TimeZoneOption, WorldClockEntry } from '../../core/models/clock.models';
import {
  BRASILIA_TZ,
  dayDifference,
  formatClockTime,
  formatOffsetDifference,
  formatUtcOffset,
  getUtcOffsetMinutes,
  getZonedParts,
  isDaytime,
} from '../../core/utils/time.utils';
import { AnalogClock } from '../../shared/analog-clock/analog-clock';

interface WorldClockView extends WorldClockEntry {
  hour: number;
  minute: number;
  second: number;
  time: string;
  period: string | null;
  date: string;
  offset: string;
  diff: string;
  dayShift: string | null;
  daytime: boolean;
}

@Component({
  selector: 'app-world-page',
  imports: [ReactiveFormsModule, AnalogClock],
  templateUrl: './world-page.html',
  styleUrl: './world-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorldPage {
  private readonly ticker = inject(ClockTickerService);
  private readonly world = inject(WorldClocksService);
  protected readonly prefs = inject(PreferencesService);

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  private readonly term = toSignal(this.searchControl.valueChanges, { initialValue: '' });
  protected readonly feedback = signal<string | null>(null);

  protected readonly results = computed(() =>
    this.world.search(this.term()).map((option) => ({
      ...option,
      added: this.world.has(option.timeZone, option.city),
    })),
  );

  protected readonly brasiliaTime = computed(() => {
    const t = formatClockTime(getZonedParts(this.ticker.now(), BRASILIA_TZ), this.prefs.hourFormat());
    return `${t.hours}:${t.minutes}${t.period ? ' ' + t.period : ''}`;
  });

  protected readonly clocks = computed<WorldClockView[]>(() => {
    const now = this.ticker.now();
    const format = this.prefs.hourFormat();
    const brasiliaOffset = getUtcOffsetMinutes(now, BRASILIA_TZ);
    return this.world.entries().map((entry) => {
      const parts = getZonedParts(now, entry.timeZone);
      const t = formatClockTime(parts, format);
      const shift = dayDifference(now, entry.timeZone, BRASILIA_TZ);
      return {
        ...entry,
        hour: parts.hour,
        minute: parts.minute,
        second: parts.second,
        time: `${t.hours}:${t.minutes}:${t.seconds}`,
        period: t.period,
        date: new Intl.DateTimeFormat('pt-BR', {
          timeZone: entry.timeZone,
          weekday: 'short',
          day: '2-digit',
          month: 'short',
        }).format(now),
        offset: formatUtcOffset(getUtcOffsetMinutes(now, entry.timeZone)),
        diff: formatOffsetDifference(getUtcOffsetMinutes(now, entry.timeZone) - brasiliaOffset),
        dayShift: shift === 0 ? null : shift > 0 ? 'amanhã' : 'ontem',
        daytime: isDaytime(parts.hour),
      };
    });
  });

  protected add(option: TimeZoneOption): void {
    const added = this.world.add(option);
    this.feedback.set(
      added ? `${option.city} adicionada aos seus relógios.` : `${option.city} já está na lista.`,
    );
  }

  protected remove(clock: WorldClockView): void {
    this.world.remove(clock.id);
    this.feedback.set(`${clock.city} removida.`);
  }

  protected restoreDefaults(): void {
    this.world.restoreDefaults();
    this.feedback.set('Lista padrão restaurada.');
  }
}
