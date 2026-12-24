export type HourFormat = '12' | '24';
export type Theme = 'light' | 'dark';

export interface TimeZoneOption {
  timeZone: string;
  city: string;
  country: string;
}

export interface WorldClockEntry {
  id: string;
  timeZone: string;
  city: string;
  country: string;
}

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Alarm {
  id: string;
  /** Horário no formato HH:mm (24h). */
  time: string;
  label: string;
  days: Weekday[];
  enabled: boolean;
}

export interface Lap {
  index: number;
  lapMs: number;
  totalMs: number;
}
