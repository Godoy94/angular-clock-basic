import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClockTickerService } from '../../core/services/clock-ticker.service';
import { PreferencesService } from '../../core/services/preferences.service';
import { WorldClocksService } from '../../core/services/world-clocks.service';
import {
  BRASILIA_TZ,
  dayPeriod,
  formatClockTime,
  formatLongDate,
  formatUtcOffset,
  getUtcOffsetMinutes,
  getZonedParts,
} from '../../core/utils/time.utils';
import { AnalogClock } from '../../shared/analog-clock/analog-clock';

@Component({
  selector: 'app-brasilia-page',
  imports: [AnalogClock, RouterLink],
  templateUrl: './brasilia-page.html',
  styleUrl: './brasilia-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrasiliaPage {
  private readonly ticker = inject(ClockTickerService);
  private readonly world = inject(WorldClocksService);
  protected readonly prefs = inject(PreferencesService);

  protected readonly parts = computed(() => getZonedParts(this.ticker.now(), BRASILIA_TZ));
  protected readonly time = computed(() => formatClockTime(this.parts(), this.prefs.hourFormat()));
  protected readonly longDate = computed(() => {
    const d = formatLongDate(this.ticker.now(), BRASILIA_TZ);
    return d.charAt(0).toUpperCase() + d.slice(1);
  });
  protected readonly greeting = computed(() => dayPeriod(this.parts().hour));
  protected readonly offset = computed(() =>
    formatUtcOffset(getUtcOffsetMinutes(this.ticker.now(), BRASILIA_TZ)),
  );
  protected readonly weekNumber = computed(() => {
    const p = this.parts();
    const date = new Date(Date.UTC(p.year, p.month - 1, p.day));
    const dayNum = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  });
  protected readonly dayOfYear = computed(() => {
    const p = this.parts();
    return (
      Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 0)) / 86400000)
    );
  });
  protected readonly worldCount = this.world.count;

  protected readonly analogLabel = computed(() => {
    const t = this.time();
    return `Relógio analógico: ${t.hours} horas, ${t.minutes} minutos${t.period ? ' ' + t.period : ''}`;
  });
}
