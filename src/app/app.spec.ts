import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { BrasiliaPage } from './features/brasilia/brasilia-page';
import { WorldPage } from './features/world/world-page';
import { StopwatchPage } from './features/stopwatch/stopwatch-page';
import { TimerPage } from './features/timer/timer-page';
import { AlarmsPage } from './features/alarms/alarms-page';
import { AnalogClock } from './shared/analog-clock/analog-clock';
import { PreferencesService } from './core/services/preferences.service';
import { AlarmsService } from './core/services/alarms.service';

function text(fixture: ComponentFixture<unknown>, selector: string): string {
  return ((fixture.nativeElement as HTMLElement).querySelector(selector)?.textContent ?? '').trim();
}

function clickButton(fixture: ComponentFixture<unknown>, label: string): void {
  const buttons = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'));
  const btn = buttons.find((b) => (b.textContent ?? '').trim() === label || b.getAttribute('aria-label') === label);
  if (!btn) throw new Error('Botão não encontrado: ' + label);
  btn.click();
  fixture.detectChanges();
}

describe('App (layout)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it('renderiza a marca, a navegação e os controles', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.brand')?.textContent).toContain('Clock Basic');
    const links = Array.from(el.querySelectorAll('nav a')).map((a) => a.textContent?.trim());
    expect(links.length).toBe(5);
    expect(links.join(' ')).toContain('Brasília');
    expect(links.join(' ')).toContain('Alarmes');
    expect(el.querySelector('a.skip-link')).toBeTruthy();
  });

  it('alterna o formato de hora e o tema pelos controles do cabeçalho', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const prefs = TestBed.inject(PreferencesService);
    clickButton(fixture, '12h');
    expect(prefs.hourFormat()).toBe('12');
    const before = prefs.theme();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.icon-btn')!.click();
    fixture.detectChanges();
    expect(prefs.theme()).not.toBe(before);
  });

  it('mostra o diálogo quando um alarme está tocando', async () => {
    const fixture = TestBed.createComponent(App);
    const alarms = TestBed.inject(AlarmsService);
    alarms.add({ time: '07:30', label: 'Acordar', days: [] });
    alarms.check(new Date(2026, 11, 24, 7, 30));
    fixture.detectChanges();
    expect(text(fixture, '[role="alertdialog"] h2')).toBe('Acordar');
    clickButton(fixture, 'Dispensar');
    expect(alarms.ringing()).toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alertdialog"]')).toBeNull();
  });
});

describe('BrasiliaPage', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T15:05:09Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('exibe o título original e o horário de Brasília', async () => {
    const fixture = TestBed.createComponent(BrasiliaPage);
    fixture.detectChanges();
    expect(text(fixture, 'h1')).toBe('Horário de Brasília');
    expect(text(fixture, '[data-testid="hours"]')).toBe('12');
    expect(text(fixture, '[data-testid="minutes"]')).toBe('05');
    expect(text(fixture, '[data-testid="seconds"]')).toBe('09');
    expect((fixture.nativeElement as HTMLElement).querySelector('[data-testid="period"]')).toBeNull();
    expect(text(fixture, '.date')).toContain('24 de dezembro de 2026');
  });

  it('alterna para o formato 12h', async () => {
    const fixture = TestBed.createComponent(BrasiliaPage);
    vi.setSystemTime(new Date('2026-12-24T18:05:09Z')); // 15:05 em Brasília
    vi.advanceTimersByTime(250); // atualiza o relógio global
    TestBed.inject(PreferencesService).setHourFormat('12');
    fixture.detectChanges();
    expect(text(fixture, '[data-testid="hours"]')).toBe('03');
    expect(text(fixture, '[data-testid="period"]')).toBe('PM');
  });

  it('renderiza o relógio analógico com os ponteiros posicionados', async () => {
    const fixture = TestBed.createComponent(BrasiliaPage);
    fixture.detectChanges();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('app-analog-clock svg');
    expect(svg).toBeTruthy();
    // 12:05:09 => ponteiro das horas em (0 + 5/60 + 9/3600) * 30 = 2,575°
    const hourHand = svg!.querySelector('.hand--hour')!.getAttribute('transform')!;
    expect(hourHand).toContain('rotate(2.57');
    expect(svg!.querySelector('.hand--second')!.getAttribute('transform')).toContain('rotate(54');
  });
});

describe('AnalogClock', () => {
  it('calcula os ângulos dos ponteiros', () => {
    const fixture = TestBed.createComponent(AnalogClock);
    fixture.componentRef.setInput('hour', 3);
    fixture.componentRef.setInput('minute', 30);
    fixture.componentRef.setInput('second', 0);
    fixture.detectChanges();
    expect(fixture.componentInstance.hourAngle()).toBe(105);
    expect(fixture.componentInstance.minuteAngle()).toBe(180);
    expect(fixture.componentInstance.ticks.length).toBe(60);
  });
});

describe('WorldPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T15:05:09Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('lista as cidades padrão com horários convertidos', async () => {
    const fixture = TestBed.createComponent(WorldPage);
    fixture.detectChanges();
    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll('.clock-card');
    expect(cards.length).toBe(5);
    const tokyo = Array.from(cards).find((c) => c.textContent?.includes('Tóquio'))!;
    expect(tokyo.querySelector('.clock-card__time')?.textContent).toContain('00:05:09');
    expect(tokyo.textContent).toContain('amanhã');
    expect(tokyo.textContent).toContain('+12 h');
  });

  it('busca, adiciona e remove cidades', async () => {
    const fixture = TestBed.createComponent(WorldPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector<HTMLInputElement>('#world-search')!;
    input.value = 'paris';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelectorAll('.results li').length).toBe(1);
    clickButton(fixture, 'Adicionar Paris');
    expect(el.querySelectorAll('.clock-card').length).toBe(6);
    expect(text(fixture, '.feedback')).toContain('Paris adicionada');
    clickButton(fixture, 'Remover Paris');
    expect(el.querySelectorAll('.clock-card').length).toBe(5);
  });

  it('mostra estado vazio e restaura o padrão', async () => {
    const fixture = TestBed.createComponent(WorldPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    for (const btn of Array.from(el.querySelectorAll<HTMLButtonElement>('.remove'))) {
      btn.click();
    }
    fixture.detectChanges();
    expect(el.querySelector('.empty')).toBeTruthy();
    clickButton(fixture, 'Restaurar padrão');
    expect(el.querySelectorAll('.clock-card').length).toBe(5);
  });
});

describe('StopwatchPage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('inicia zerado', async () => {
    const fixture = TestBed.createComponent(StopwatchPage);
    fixture.detectChanges();
    expect(text(fixture, '.stopwatch__display')).toBe('00:00:00,00');
    expect(text(fixture, '.stopwatch__state')).toBe('Pronto para iniciar');
  });

  it('conta o tempo, registra voltas, pausa e zera', async () => {
    const fixture = TestBed.createComponent(StopwatchPage);
    const c = fixture.componentInstance;
    c.start();
    vi.advanceTimersByTime(1500);
    c.lap();
    vi.advanceTimersByTime(2500);
    c.lap();
    c.pause();
    expect(c.elapsed()).toBeGreaterThanOrEqual(3990);
    expect(c.laps().length).toBe(2);
    expect(c.laps()[0].lapMs).toBeGreaterThanOrEqual(1490);
    expect(c.laps()[1].totalMs).toBe(c.elapsed());
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.laps tbody tr').length).toBe(2);
    expect(text(fixture, '.stopwatch__state')).toBe('Pausado');

    const paused = c.elapsed();
    vi.advanceTimersByTime(1000);
    expect(c.elapsed()).toBe(paused);

    c.reset();
    expect(c.elapsed()).toBe(0);
    expect(c.laps().length).toBe(0);
  });

  it('não registra volta quando pausado', () => {
    const fixture = TestBed.createComponent(StopwatchPage);
    fixture.componentInstance.lap();
    expect(fixture.componentInstance.laps().length).toBe(0);
  });
});

describe('TimerPage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('inicia ocioso com 5 minutos no formulário', async () => {
    const fixture = TestBed.createComponent(TimerPage);
    fixture.detectChanges();
    expect(fixture.componentInstance.status()).toBe('idle');
    expect(text(fixture, '.timer__display')).toBe('00:00:00');
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.presets button').length).toBe(8);
  });

  it('usa uma predefinição, faz contagem regressiva e finaliza', async () => {
    const fixture = TestBed.createComponent(TimerPage);
    const c = fixture.componentInstance;
    c.applyPreset(60);
    expect(c.status()).toBe('running');
    vi.advanceTimersByTime(10000);
    expect(c.remaining()).toBeLessThanOrEqual(50000);
    fixture.detectChanges();
    expect(text(fixture, '.timer__display')).toBe('00:00:50');
    c.pause();
    expect(c.status()).toBe('paused');
    c.addMinute();
    expect(c.remaining()).toBeGreaterThan(100000);
    c.resume();
    vi.advanceTimersByTime(120000);
    expect(c.status()).toBe('finished');
    expect(c.remaining()).toBe(0);
    fixture.detectChanges();
    expect(text(fixture, '.timer__status')).toBe('Tempo esgotado!');
    c.reset();
    expect(c.status()).toBe('idle');
  });

  it('rejeita tempo zero', () => {
    const fixture = TestBed.createComponent(TimerPage);
    const c = fixture.componentInstance;
    c['form'].setValue({ hours: 0, minutes: 0, seconds: 0 });
    c.startFromForm();
    expect(c.status()).toBe('idle');
  });
});

describe('AlarmsPage', () => {
  beforeEach(() => localStorage.clear());

  it('cria um alarme pelo formulário com dias selecionados', async () => {
    const fixture = TestBed.createComponent(AlarmsPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.empty')).toBeTruthy();
    const label = el.querySelector<HTMLInputElement>('#alarm-label')!;
    label.value = 'Reunião';
    label.dispatchEvent(new Event('input'));
    clickButton(fixture, 'Dias úteis');
    clickButton(fixture, 'Salvar alarme');
    const alarms = TestBed.inject(AlarmsService);
    expect(alarms.alarms().length).toBe(1);
    expect(alarms.alarms()[0].label).toBe('Reunião');
    expect(alarms.alarms()[0].days).toEqual([1, 2, 3, 4, 5]);
    expect(text(fixture, '.alarm__days')).toBe('Dias úteis');
  });

  it('ativa/desativa e remove alarmes', async () => {
    const alarms = TestBed.inject(AlarmsService);
    const a = alarms.add({ time: '22:00', label: 'Dormir', days: [] });
    const fixture = TestBed.createComponent(AlarmsPage);
    fixture.detectChanges();
    const checkbox = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('.switch input')!;
    checkbox.click();
    fixture.detectChanges();
    expect(alarms.alarms().find((x) => x.id === a.id)?.enabled).toBe(false);
    clickButton(fixture, 'Remover alarme Dormir');
    expect(alarms.alarms().length).toBe(0);
  });
});
