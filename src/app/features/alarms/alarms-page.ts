import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AlarmsService, describeDays } from '../../core/services/alarms.service';
import { ClockTickerService } from '../../core/services/clock-ticker.service';
import { PreferencesService } from '../../core/services/preferences.service';
import { SoundService } from '../../core/services/sound.service';
import { Alarm, Weekday } from '../../core/models/clock.models';
import { formatClockTime, pad2 } from '../../core/utils/time.utils';

@Component({
  selector: 'app-alarms-page',
  imports: [ReactiveFormsModule],
  templateUrl: './alarms-page.html',
  styleUrl: './alarms-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlarmsPage {
  private readonly fb = inject(FormBuilder);
  private readonly sound = inject(SoundService);
  private readonly ticker = inject(ClockTickerService);
  protected readonly alarmsService = inject(AlarmsService);
  protected readonly prefs = inject(PreferencesService);

  protected readonly weekdays: { value: Weekday; short: string; long: string }[] = [
    { value: 0, short: 'D', long: 'Domingo' },
    { value: 1, short: 'S', long: 'Segunda-feira' },
    { value: 2, short: 'T', long: 'Terça-feira' },
    { value: 3, short: 'Q', long: 'Quarta-feira' },
    { value: 4, short: 'Q', long: 'Quinta-feira' },
    { value: 5, short: 'S', long: 'Sexta-feira' },
    { value: 6, short: 'S', long: 'Sábado' },
  ];

  protected readonly form = this.fb.nonNullable.group({
    time: ['07:00', [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)]],
    label: ['', [Validators.maxLength(40)]],
  });

  protected readonly selectedDays = signal<Weekday[]>([]);
  protected readonly feedback = signal<string | null>(null);

  protected readonly localTime = computed(() => {
    const now = this.ticker.now();
    const t = formatClockTime(
      { hour: now.getHours(), minute: now.getMinutes(), second: now.getSeconds() },
      this.prefs.hourFormat(),
    );
    return `${t.hours}:${t.minutes}:${t.seconds}${t.period ? ' ' + t.period : ''}`;
  });

  protected readonly nextAlarmText = computed(() => {
    const next = this.alarmsService.nextAlarm();
    if (!next) return 'Nenhum alarme ativo.';
    const diffMs = next.at.getTime() - this.ticker.now().getTime();
    const minutes = Math.max(1, Math.ceil(diffMs / 60000));
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    const when = h > 0 ? `${h} h${m ? ' e ' + m + ' min' : ''}` : `${m} min`;
    return `Próximo: “${next.alarm.label}” às ${this.formatAlarmTime(next.alarm.time)} (em ${when}).`;
  });

  protected formatAlarmTime(time: string): string {
    if (this.prefs.hourFormat() === '24') return time;
    const [h, m] = time.split(':').map(Number);
    const t = formatClockTime({ hour: h, minute: m, second: 0 }, '12');
    return `${t.hours}:${pad2(m)} ${t.period}`;
  }

  protected describe = describeDays;

  protected isDaySelected(day: Weekday): boolean {
    return this.selectedDays().includes(day);
  }

  protected toggleDay(day: Weekday): void {
    this.selectedDays.update((days) =>
      days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
    );
  }

  protected setDays(days: Weekday[]): void {
    this.selectedDays.set(days);
  }

  protected submit(): void {
    this.sound.unlock();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { time, label } = this.form.getRawValue();
    const alarm = this.alarmsService.add({ time, label, days: this.selectedDays() });
    this.feedback.set(`Alarme “${alarm.label}” criado para ${alarm.time}.`);
    this.form.controls.label.reset('');
    this.selectedDays.set([]);
  }

  protected toggle(alarm: Alarm): void {
    this.sound.unlock();
    this.alarmsService.toggle(alarm.id);
  }

  protected remove(alarm: Alarm): void {
    this.alarmsService.remove(alarm.id);
    this.feedback.set(`Alarme “${alarm.label}” removido.`);
  }
}
