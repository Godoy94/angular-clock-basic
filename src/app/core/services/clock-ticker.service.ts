import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/** Mantém um sinal com o instante atual, atualizado a cada 250 ms. */
@Injectable({ providedIn: 'root' })
export class ClockTickerService {
  private readonly current = signal(new Date());
  readonly now = this.current.asReadonly();

  constructor() {
    const id = setInterval(() => this.current.set(new Date()), 250);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }
}
