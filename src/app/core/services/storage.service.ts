import { Injectable } from '@angular/core';

/** Acesso seguro ao localStorage (tolera modo privado/armazenamento bloqueado). */
@Injectable({ providedIn: 'root' })
export class StorageService {
  read<T>(key: string, fallback: T, validate: (value: unknown) => value is T): T {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed: unknown = JSON.parse(raw);
      return validate(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  write(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Armazenamento indisponível: mantém apenas em memória.
    }
  }
}
