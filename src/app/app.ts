import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AlarmsService } from './core/services/alarms.service';
import { PreferencesService } from './core/services/preferences.service';

interface NavItem {
  path: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly prefs = inject(PreferencesService);
  protected readonly alarms = inject(AlarmsService);

  protected readonly nav: NavItem[] = [
    { path: '/brasilia', label: 'Brasília', icon: '🕒' },
    { path: '/mundo', label: 'Mundo', icon: '🌍' },
    { path: '/cronometro', label: 'Cronômetro', icon: '⏱️' },
    { path: '/temporizador', label: 'Temporizador', icon: '⏳' },
    { path: '/alarmes', label: 'Alarmes', icon: '⏰' },
  ];
}
