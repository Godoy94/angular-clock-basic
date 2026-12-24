import { Injectable, computed, inject, signal } from '@angular/core';
import { DEFAULT_WORLD_CLOCKS, TIMEZONE_CATALOG } from '../data/timezones';
import { TimeZoneOption, WorldClockEntry } from '../models/clock.models';
import { createId, normalizeText } from '../utils/time.utils';
import { StorageService } from './storage.service';

const STORAGE_KEY = 'clock-basic:world-clocks';

function isWorldClockList(value: unknown): value is WorldClockEntry[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as WorldClockEntry).id === 'string' &&
        typeof (item as WorldClockEntry).timeZone === 'string' &&
        typeof (item as WorldClockEntry).city === 'string' &&
        typeof (item as WorldClockEntry).country === 'string',
    )
  );
}

/** Lista de relógios mundiais escolhidos pelo usuário, persistida no localStorage. */
@Injectable({ providedIn: 'root' })
export class WorldClocksService {
  private readonly storage = inject(StorageService);

  private readonly entriesSignal = signal<WorldClockEntry[]>(
    this.storage.read<WorldClockEntry[]>(
      STORAGE_KEY,
      DEFAULT_WORLD_CLOCKS.map((c) => ({ ...c, id: createId() })),
      isWorldClockList,
    ),
  );

  readonly entries = this.entriesSignal.asReadonly();
  readonly count = computed(() => this.entriesSignal().length);

  readonly catalog: readonly TimeZoneOption[] = TIMEZONE_CATALOG;

  /** Busca cidades do catálogo por nome da cidade, país ou fuso (ignora acentos). */
  search(term: string): TimeZoneOption[] {
    const q = normalizeText(term);
    if (!q) return [...this.catalog];
    return this.catalog.filter((c) =>
      [c.city, c.country, c.timeZone.replace(/[_/]/g, ' ')].some((field) =>
        normalizeText(field).includes(q),
      ),
    );
  }

  has(timeZone: string, city: string): boolean {
    return this.entriesSignal().some((e) => e.timeZone === timeZone && e.city === city);
  }

  /** Adiciona uma cidade. Retorna false se já existir. */
  add(option: TimeZoneOption): boolean {
    if (this.has(option.timeZone, option.city)) return false;
    this.update([...this.entriesSignal(), { ...option, id: createId() }]);
    return true;
  }

  remove(id: string): void {
    this.update(this.entriesSignal().filter((e) => e.id !== id));
  }

  clear(): void {
    this.update([]);
  }

  restoreDefaults(): void {
    this.update(DEFAULT_WORLD_CLOCKS.map((c) => ({ ...c, id: createId() })));
  }

  private update(entries: WorldClockEntry[]): void {
    this.entriesSignal.set(entries);
    this.storage.write(STORAGE_KEY, entries);
  }
}
