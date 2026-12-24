import { Injectable, effect, inject, signal } from '@angular/core';
import { HourFormat, Theme } from '../models/clock.models';
import { StorageService } from './storage.service';

const FORMAT_KEY = 'clock-basic:hour-format';
const THEME_KEY = 'clock-basic:theme';

const isHourFormat = (v: unknown): v is HourFormat => v === '12' || v === '24';
const isTheme = (v: unknown): v is Theme => v === 'light' || v === 'dark';

/** Preferências globais: formato de hora (12h/24h) e tema claro/escuro. */
@Injectable({ providedIn: 'root' })
export class PreferencesService {
  private readonly storage = inject(StorageService);

  private readonly formatSignal = signal<HourFormat>(
    this.storage.read<HourFormat>(FORMAT_KEY, '24', isHourFormat),
  );
  private readonly themeSignal = signal<Theme>(
    this.storage.read<Theme>(THEME_KEY, this.systemTheme(), isTheme),
  );

  readonly hourFormat = this.formatSignal.asReadonly();
  readonly theme = this.themeSignal.asReadonly();

  constructor() {
    effect(() => {
      const theme = this.themeSignal();
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.style.colorScheme = theme;
      }
    });
  }

  setHourFormat(format: HourFormat): void {
    this.formatSignal.set(format);
    this.storage.write(FORMAT_KEY, format);
  }

  toggleHourFormat(): void {
    this.setHourFormat(this.formatSignal() === '24' ? '12' : '24');
  }

  setTheme(theme: Theme): void {
    this.themeSignal.set(theme);
    this.storage.write(THEME_KEY, theme);
  }

  toggleTheme(): void {
    this.setTheme(this.themeSignal() === 'dark' ? 'light' : 'dark');
  }

  private systemTheme(): Theme {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }
}
