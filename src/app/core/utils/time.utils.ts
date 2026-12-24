import { HourFormat, Weekday } from '../models/clock.models';

export const BRASILIA_TZ = 'America/Sao_Paulo';

export interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: Weekday;
}

const WEEKDAY_INDEX: Record<string, Weekday> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const partsCache = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = partsCache.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
    });
    partsCache.set(timeZone, fmt);
  }
  return fmt;
}

/** Verifica se um identificador IANA de fuso horário é válido. */
export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Extrai os componentes de data/hora de um instante em um fuso horário. */
export function getZonedParts(date: Date, timeZone: string): ZonedParts {
  const parts = partsFormatter(timeZone).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? '0';
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour: Number(get('hour')) % 24,
    minute: Number(get('minute')),
    second: Number(get('second')),
    weekday: WEEKDAY_INDEX[get('weekday')] ?? 0,
  };
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export interface FormattedTime {
  hours: string;
  minutes: string;
  seconds: string;
  period: 'AM' | 'PM' | null;
}

/** Formata horas/minutos/segundos em 12h ou 24h. */
export function formatClockTime(
  parts: Pick<ZonedParts, 'hour' | 'minute' | 'second'>,
  format: HourFormat,
): FormattedTime {
  if (format === '24') {
    return {
      hours: pad2(parts.hour),
      minutes: pad2(parts.minute),
      seconds: pad2(parts.second),
      period: null,
    };
  }
  const h12 = parts.hour % 12 === 0 ? 12 : parts.hour % 12;
  return {
    hours: pad2(h12),
    minutes: pad2(parts.minute),
    seconds: pad2(parts.second),
    period: parts.hour < 12 ? 'AM' : 'PM',
  };
}

/** Deslocamento do fuso em minutos em relação ao UTC para o instante informado. */
export function getUtcOffsetMinutes(date: Date, timeZone: string): number {
  const p = getZonedParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const truncated = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((asUtc - truncated) / 60000);
}

/** Formata um deslocamento em minutos como "UTC-03:00". */
export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? '-' : '+';
  const abs = Math.abs(offsetMinutes);
  return `UTC${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`;
}

/** Diferença em horas entre dois fusos, ex.: "+4 h", "-1,5 h" ou "mesmo horário". */
export function formatOffsetDifference(diffMinutes: number): string {
  if (diffMinutes === 0) {
    return 'mesmo horário';
  }
  const sign = diffMinutes > 0 ? '+' : '-';
  const hours = Math.abs(diffMinutes) / 60;
  const text = Number.isInteger(hours) ? String(hours) : hours.toFixed(1).replace('.', ',');
  return `${sign}${text} h`;
}

/** Diferença de dias entre a data no fuso e a data de referência (-1, 0, 1...). */
export function dayDifference(date: Date, timeZone: string, referenceZone: string): number {
  const a = getZonedParts(date, timeZone);
  const b = getZonedParts(date, referenceZone);
  const da = Date.UTC(a.year, a.month - 1, a.day);
  const db = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((da - db) / 86400000);
}

/** Data por extenso em pt-BR, ex.: "quinta-feira, 24 de dezembro de 2026". */
export function formatLongDate(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/** Período do dia a partir da hora. */
export function dayPeriod(hour: number): string {
  if (hour < 6) return 'Boa madrugada';
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Indica se é horário diurno (entre 6h e 18h) no fuso. */
export function isDaytime(hour: number): boolean {
  return hour >= 6 && hour < 18;
}

/** Formata duração em ms como HH:MM:SS,cc (centésimos). */
export function formatDuration(ms: number, withCentiseconds = true): string {
  const safe = Math.max(0, Math.floor(ms));
  const centis = Math.floor((safe % 1000) / 10);
  const totalSeconds = Math.floor(safe / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const base = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  return withCentiseconds ? `${base},${pad2(centis)}` : base;
}

/** Remove acentos e normaliza para busca. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
