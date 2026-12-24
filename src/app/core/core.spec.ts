import { TestBed } from '@angular/core/testing';
import {
  BRASILIA_TZ,
  dayDifference,
  dayPeriod,
  formatClockTime,
  formatDuration,
  formatLongDate,
  formatOffsetDifference,
  formatUtcOffset,
  getUtcOffsetMinutes,
  getZonedParts,
  isDaytime,
  isValidTimeZone,
  normalizeText,
} from './utils/time.utils';
import { StorageService } from './services/storage.service';
import { PreferencesService } from './services/preferences.service';
import { WorldClocksService } from './services/world-clocks.service';
import { AlarmsService, describeDays, nextOccurrence, shouldRing } from './services/alarms.service';
import { Alarm } from './models/clock.models';

// 2026-12-24T15:05:09Z => 12:05:09 em Brasília (UTC-3)
const instant = new Date('2026-12-24T15:05:09Z');

describe('time.utils', () => {
  it('extrai as partes do horário de Brasília', () => {
    const p = getZonedParts(instant, BRASILIA_TZ);
    expect(p.hour).toBe(12);
    expect(p.minute).toBe(5);
    expect(p.second).toBe(9);
    expect(p.day).toBe(24);
    expect(p.weekday).toBe(4);
  });

  it('extrai partes em outros fusos, inclusive com meia hora', () => {
    expect(getZonedParts(instant, 'Asia/Tokyo').hour).toBe(0);
    expect(getZonedParts(instant, 'Asia/Kolkata').minute).toBe(35);
    expect(getZonedParts(new Date('2026-12-24T02:30:00Z'), BRASILIA_TZ).hour).toBe(23);
  });

  it('valida fusos horários', () => {
    expect(isValidTimeZone('Europe/Lisbon')).toBe(true);
    expect(isValidTimeZone('Marte/Olympus')).toBe(false);
  });

  it('formata em 24h com zeros à esquerda', () => {
    expect(formatClockTime({ hour: 3, minute: 4, second: 5 }, '24')).toEqual({
      hours: '03',
      minutes: '04',
      seconds: '05',
      period: null,
    });
  });

  it('formata em 12h com AM/PM e trata meia-noite e meio-dia', () => {
    expect(formatClockTime({ hour: 0, minute: 0, second: 0 }, '12')).toMatchObject({ hours: '12', period: 'AM' });
    expect(formatClockTime({ hour: 12, minute: 0, second: 0 }, '12')).toMatchObject({ hours: '12', period: 'PM' });
    expect(formatClockTime({ hour: 15, minute: 7, second: 1 }, '12')).toEqual({
      hours: '03',
      minutes: '07',
      seconds: '01',
      period: 'PM',
    });
  });

  it('calcula e formata deslocamentos UTC', () => {
    expect(getUtcOffsetMinutes(instant, BRASILIA_TZ)).toBe(-180);
    expect(getUtcOffsetMinutes(instant, 'Asia/Kolkata')).toBe(330);
    expect(formatUtcOffset(-180)).toBe('UTC-03:00');
    expect(formatUtcOffset(330)).toBe('UTC+05:30');
    expect(formatUtcOffset(0)).toBe('UTC+00:00');
  });

  it('descreve a diferença em relação a Brasília', () => {
    expect(formatOffsetDifference(0)).toBe('mesmo horário');
    expect(formatOffsetDifference(240)).toBe('+4 h');
    expect(formatOffsetDifference(-90)).toBe('-1,5 h');
  });

  it('detecta mudança de dia entre fusos', () => {
    expect(dayDifference(instant, 'Asia/Tokyo', BRASILIA_TZ)).toBe(1);
    expect(dayDifference(instant, 'Europe/London', BRASILIA_TZ)).toBe(0);
    const late = new Date('2026-12-25T02:00:00Z'); // 23:00 em Brasília, 21:00 em LA do dia 24
    expect(dayDifference(late, 'America/Los_Angeles', BRASILIA_TZ)).toBe(0);
    const early = new Date('2026-12-24T04:00:00Z'); // 01:00 em Brasília, dia 24 20:00 em LA do dia 23
    expect(dayDifference(early, 'America/Los_Angeles', BRASILIA_TZ)).toBe(-1);
  });

  it('formata a data por extenso em pt-BR', () => {
    expect(formatLongDate(instant, BRASILIA_TZ)).toBe('quinta-feira, 24 de dezembro de 2026');
  });

  it('define saudação e período do dia', () => {
    expect(dayPeriod(3)).toBe('Boa madrugada');
    expect(dayPeriod(8)).toBe('Bom dia');
    expect(dayPeriod(14)).toBe('Boa tarde');
    expect(dayPeriod(21)).toBe('Boa noite');
    expect(isDaytime(6)).toBe(true);
    expect(isDaytime(18)).toBe(false);
  });

  it('formata durações', () => {
    expect(formatDuration(0)).toBe('00:00:00,00');
    expect(formatDuration(3723456)).toBe('01:02:03,45');
    expect(formatDuration(65000, false)).toBe('00:01:05');
    expect(formatDuration(-10)).toBe('00:00:00,00');
  });

  it('normaliza texto para busca ignorando acentos', () => {
    expect(normalizeText('  Tóquio ')).toBe('toquio');
    expect(normalizeText('São Paulo')).toBe('sao paulo');
  });
});

describe('StorageService', () => {
  const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

  beforeEach(() => localStorage.clear());

  it('retorna o fallback quando não há valor', () => {
    expect(TestBed.inject(StorageService).read('x', ['a'], isStringArray)).toEqual(['a']);
  });

  it('grava e lê valores', () => {
    const s = TestBed.inject(StorageService);
    s.write('x', ['b']);
    expect(s.read('x', [], isStringArray)).toEqual(['b']);
  });

  it('retorna o fallback para JSON inválido ou tipo inesperado', () => {
    const s = TestBed.inject(StorageService);
    localStorage.setItem('bad', '{nope');
    localStorage.setItem('wrong', '[1,2]');
    expect(s.read('bad', ['f'], isStringArray)).toEqual(['f']);
    expect(s.read('wrong', ['f'], isStringArray)).toEqual(['f']);
  });
});

describe('PreferencesService', () => {
  beforeEach(() => localStorage.clear());

  it('usa 24h por padrão e alterna o formato persistindo', () => {
    const prefs = TestBed.inject(PreferencesService);
    expect(prefs.hourFormat()).toBe('24');
    prefs.toggleHourFormat();
    expect(prefs.hourFormat()).toBe('12');
    expect(localStorage.getItem('clock-basic:hour-format')).toBe('"12"');
  });

  it('alterna o tema e aplica no documento', () => {
    const prefs = TestBed.inject(PreferencesService);
    prefs.setTheme('light');
    prefs.toggleTheme();
    TestBed.tick();
    expect(prefs.theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('clock-basic:theme')).toBe('"dark"');
  });
});

describe('WorldClocksService', () => {
  beforeEach(() => localStorage.clear());

  it('inicia com as cidades padrão', () => {
    const svc = TestBed.inject(WorldClocksService);
    expect(svc.count()).toBe(5);
    expect(svc.entries().map((e) => e.city)).toContain('Tóquio');
  });

  it('busca ignorando acentos e por país', () => {
    const svc = TestBed.inject(WorldClocksService);
    expect(svc.search('toquio').map((c) => c.city)).toEqual(['Tóquio']);
    expect(svc.search('portugal').map((c) => c.city)).toEqual(expect.arrayContaining(['Lisboa', 'Açores']));
    expect(svc.search('xyzxyz')).toEqual([]);
    expect(svc.search('').length).toBe(svc.catalog.length);
  });

  it('adiciona sem duplicar, remove e persiste', () => {
    const svc = TestBed.inject(WorldClocksService);
    expect(svc.add({ timeZone: 'Europe/Paris', city: 'Paris', country: 'França' })).toBe(true);
    expect(svc.add({ timeZone: 'Europe/Paris', city: 'Paris', country: 'França' })).toBe(false);
    expect(svc.count()).toBe(6);
    const tokyo = svc.entries().find((e) => e.city === 'Tóquio')!;
    svc.remove(tokyo.id);
    expect(svc.has('Asia/Tokyo', 'Tóquio')).toBe(false);
    const stored = JSON.parse(localStorage.getItem('clock-basic:world-clocks')!) as { city: string }[];
    expect(stored.map((e) => e.city)).toContain('Paris');
    expect(stored.map((e) => e.city)).not.toContain('Tóquio');
  });

  it('limpa e restaura os padrões', () => {
    const svc = TestBed.inject(WorldClocksService);
    svc.clear();
    expect(svc.count()).toBe(0);
    svc.restoreDefaults();
    expect(svc.count()).toBe(5);
  });

  it('carrega a lista salva anteriormente', () => {
    localStorage.setItem(
      'clock-basic:world-clocks',
      JSON.stringify([{ id: '1', timeZone: 'Europe/Rome', city: 'Roma', country: 'Itália' }]),
    );
    expect(TestBed.inject(WorldClocksService).entries()[0].city).toBe('Roma');
  });
});

describe('Alarmes: regras', () => {
  const base: Alarm = { id: 'a', time: '07:30', label: 'Acordar', days: [], enabled: true };

  it('toca no horário exato quando ativo', () => {
    expect(shouldRing(base, new Date(2026, 11, 24, 7, 30, 10))).toBe(true);
    expect(shouldRing(base, new Date(2026, 11, 24, 7, 31, 0))).toBe(false);
    expect(shouldRing({ ...base, enabled: false }, new Date(2026, 11, 24, 7, 30))).toBe(false);
  });

  it('respeita os dias da semana', () => {
    const weekdays = { ...base, days: [1, 2, 3, 4, 5] as Alarm['days'] };
    expect(shouldRing(weekdays, new Date(2026, 11, 24, 7, 30))).toBe(true); // quinta
    expect(shouldRing(weekdays, new Date(2026, 11, 26, 7, 30))).toBe(false); // sábado
  });

  it('calcula a próxima ocorrência', () => {
    const from = new Date(2026, 11, 24, 8, 0);
    expect(nextOccurrence(base, from)).toEqual(new Date(2026, 11, 25, 7, 30));
    expect(nextOccurrence({ ...base, enabled: false }, from)).toBeNull();
    const monday = nextOccurrence({ ...base, days: [1] }, from);
    expect(monday?.getDay()).toBe(1);
  });

  it('descreve os dias de repetição', () => {
    expect(describeDays([])).toBe('Uma vez');
    expect(describeDays([0, 1, 2, 3, 4, 5, 6])).toBe('Todos os dias');
    expect(describeDays([5, 1, 2, 3, 4])).toBe('Dias úteis');
    expect(describeDays([0, 6])).toBe('Fins de semana');
    expect(describeDays([2, 4])).toBe('Ter, Qui');
  });
});

describe('AlarmsService', () => {
  beforeEach(() => localStorage.clear());

  it('adiciona, ordena, alterna, remove e persiste', () => {
    const svc = TestBed.inject(AlarmsService);
    const a = svc.add({ time: '09:00', label: '', days: [] });
    svc.add({ time: '06:15', label: 'Corrida', days: [1, 3] });
    expect(a.label).toBe('Alarme');
    expect(svc.sorted().map((x) => x.time)).toEqual(['06:15', '09:00']);
    svc.toggle(a.id);
    expect(svc.enabledCount()).toBe(1);
    svc.remove(a.id);
    expect(svc.alarms().length).toBe(1);
    const stored = JSON.parse(localStorage.getItem('clock-basic:alarms')!) as Alarm[];
    expect(stored[0].label).toBe('Corrida');
  });

  it('dispara o alarme uma única vez por minuto e desativa alarmes únicos', () => {
    const svc = TestBed.inject(AlarmsService);
    const a = svc.add({ time: '07:30', label: 'Acordar', days: [] });
    svc.check(new Date(2026, 11, 24, 7, 30, 1));
    expect(svc.ringing()?.id).toBe(a.id);
    expect(svc.alarms()[0].enabled).toBe(false);
    svc.dismiss();
    expect(svc.ringing()).toBeNull();
    svc.toggle(a.id);
    svc.check(new Date(2026, 11, 24, 7, 30, 40));
    expect(svc.ringing()).toBeNull();
  });
});
