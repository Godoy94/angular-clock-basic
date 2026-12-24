import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Alarm, Weekday } from '../models/clock.models';
import { createId, getZonedParts, pad2 } from '../utils/time.utils';
import { ClockTickerService } from './clock-ticker.service';
import { SoundService } from './sound.service';
import { StorageService } from './storage.service';

const STORAGE_KEY = 'clock-basic:alarms';

export interface NewAlarm {
  time: string;
  label: string;
  days: Weekday[];
}

function isAlarmList(value: unknown): value is Alarm[] {
  return (
    Array.isArray(value) &&
    value.every((item) => {
      if (typeof item !== 'object' || item === null) return false;
      const a = item as Alarm;
      return (
        typeof a.id === 'string' &&
        typeof a.time === 'string' &&
        /^\d{2}:\d{2}$/.test(a.time) &&
        typeof a.label === 'string' &&
        Array.isArray(a.days) &&
        typeof a.enabled === 'boolean'
      );
    })
  );
}

/** Verifica se um alarme deve tocar no instante informado (horário local do dispositivo). */
export function shouldRing(alarm: Alarm, now: Date): boolean {
  if (!alarm.enabled) return false;
  const [h, m] = alarm.time.split(':').map(Number);
  if (now.getHours() !== h || now.getMinutes() !== m) return false;
  return alarm.days.length === 0 || alarm.days.includes(now.getDay() as Weekday);
}

/** Próxima ocorrência de um alarme a partir de "from" (ou null se desativado). */
export function nextOccurrence(alarm: Alarm, from: Date): Date | null {
  if (!alarm.enabled) return null;
  const [h, m] = alarm.time.split(':').map(Number);
  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(from);
    candidate.setDate(from.getDate() + offset);
    candidate.setHours(h, m, 0, 0);
    if (candidate.getTime() <= from.getTime()) continue;
    if (alarm.days.length === 0 || alarm.days.includes(candidate.getDay() as Weekday)) {
      return candidate;
    }
  }
  return null;
}

/** Lista de alarmes persistida no localStorage, com verificação contínua de disparo. */
@Injectable({ providedIn: 'root' })
export class AlarmsService {
  private readonly storage = inject(StorageService);
  private readonly ticker = inject(ClockTickerService);
  private readonly sound = inject(SoundService);

  private readonly alarmsSignal = signal<Alarm[]>(
    this.storage.read<Alarm[]>(STORAGE_KEY, [], isAlarmList),
  );
  private readonly ringingSignal = signal<Alarm | null>(null);
  private lastCheckedMinute = '';
  private readonly firedKeys = new Set<string>();
  private snoozed: { alarm: Alarm; at: number }[] = [];

  readonly alarms = this.alarmsSignal.asReadonly();
  readonly ringing = this.ringingSignal.asReadonly();
  readonly enabledCount = computed(() => this.alarmsSignal().filter((a) => a.enabled).length);

  readonly sorted = computed(() =>
    [...this.alarmsSignal()].sort((a, b) => a.time.localeCompare(b.time)),
  );

  readonly nextAlarm = computed(() => {
    const now = this.ticker.now();
    let best: { alarm: Alarm; at: Date } | null = null;
    for (const alarm of this.alarmsSignal()) {
      const at = nextOccurrence(alarm, now);
      if (at && (!best || at < best.at)) best = { alarm, at };
    }
    return best;
  });

  constructor() {
    effect(() => this.check(this.ticker.now()));
  }

  add(input: NewAlarm): Alarm {
    const alarm: Alarm = {
      id: createId(),
      time: input.time,
      label: input.label.trim() || 'Alarme',
      days: [...input.days].sort(),
      enabled: true,
    };
    this.update([...this.alarmsSignal(), alarm]);
    return alarm;
  }

  remove(id: string): void {
    this.update(this.alarmsSignal().filter((a) => a.id !== id));
    if (this.ringingSignal()?.id === id) this.ringingSignal.set(null);
  }

  toggle(id: string): void {
    this.update(
      this.alarmsSignal().map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
    );
  }

  dismiss(): void {
    this.ringingSignal.set(null);
  }

  /** Adia o alarme que está tocando por N minutos. */
  snooze(minutes = 5): void {
    const alarm = this.ringingSignal();
    if (!alarm) return;
    this.snoozed.push({ alarm, at: Date.now() + minutes * 60000 });
    this.ringingSignal.set(null);
  }

  /** Verifica alarmes e sonecas para o instante informado. */
  check(now: Date): void {
    const minuteKey = `${now.toDateString()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    if (minuteKey !== this.lastCheckedMinute) {
      this.lastCheckedMinute = minuteKey;
      for (const alarm of this.alarmsSignal()) {
        const key = `${alarm.id}@${minuteKey}`;
        if (shouldRing(alarm, now) && !this.firedKeys.has(key)) {
          this.firedKeys.add(key);
          this.ring(alarm);
        }
      }
    }
    const due = this.snoozed.filter((s) => s.at <= now.getTime());
    if (due.length) {
      this.snoozed = this.snoozed.filter((s) => s.at > now.getTime());
      this.ring(due[0].alarm);
    }
  }

  private ring(alarm: Alarm): void {
    this.ringingSignal.set(alarm);
    this.sound.alarmPattern();
    // Alarme único (sem repetição): desativa após tocar.
    if (alarm.days.length === 0) {
      this.update(this.alarmsSignal().map((a) => (a.id === alarm.id ? { ...a, enabled: false } : a)));
    }
  }

  private update(alarms: Alarm[]): void {
    this.alarmsSignal.set(alarms);
    this.storage.write(STORAGE_KEY, alarms);
  }
}

/** Descrição legível dos dias de repetição. */
export function describeDays(days: readonly Weekday[]): string {
  if (days.length === 0) return 'Uma vez';
  if (days.length === 7) return 'Todos os dias';
  const sorted = [...days].sort();
  if (sorted.join() === '1,2,3,4,5') return 'Dias úteis';
  if (sorted.join() === '0,6') return 'Fins de semana';
  const names = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return sorted.map((d) => names[d]).join(', ');
}

export function localTimeString(date: Date): string {
  const p = getZonedParts(date, Intl.DateTimeFormat().resolvedOptions().timeZone);
  return `${pad2(p.hour)}:${pad2(p.minute)}`;
}
