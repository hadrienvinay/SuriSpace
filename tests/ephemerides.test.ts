import { describe, expect, it } from 'vitest';
import {
  computeDailyInfo,
  computeEvents,
  computeMoonPhases,
  computeMoonPhasesRange,
  getCurrentMonthInfo,
  moonDistanceKm,
} from '@/lib/ephemerides';

// Date fixe : les éphémérides sont déterministes, on peut asserter sur des valeurs réelles.
const REF = new Date('2026-03-15T12:00:00Z');

describe('getCurrentMonthInfo', () => {
  it('donne le mois en français et les bornes UTC', () => {
    const info = getCurrentMonthInfo(REF);
    expect(info).toMatchObject({ year: 2026, month: 2, monthName: 'Mars', monthNameShort: 'mars' });
    expect(info.start.toISOString()).toBe('2026-03-01T00:00:00.000Z');
    expect(info.end.toISOString()).toBe('2026-04-01T00:00:00.000Z');
  });

  it('passe correctement à l’année suivante en décembre', () => {
    const info = getCurrentMonthInfo(new Date('2026-12-10T00:00:00Z'));
    expect(info.monthName).toBe('Décembre');
    expect(info.end.toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });
});

describe('moonDistanceKm', () => {
  it('reste dans la plage périgée/apogée réelle', () => {
    const d = moonDistanceKm(REF);
    expect(d).toBeGreaterThan(355_000);
    expect(d).toBeLessThan(410_000);
    expect(Number.isInteger(d)).toBe(true);
  });
});

describe('computeMoonPhases', () => {
  const phases = computeMoonPhases(REF);

  it('retourne les phases du mois demandé uniquement', () => {
    expect(phases.length).toBeGreaterThanOrEqual(3);
    expect(phases.length).toBeLessThanOrEqual(5);
    for (const p of phases) {
      expect(p.date).toMatch(/mars$/);
      expect(p.dayNumber).toBeGreaterThanOrEqual(1);
      expect(p.dayNumber).toBeLessThanOrEqual(31);
    }
  });

  it('nomme et met en avant la pleine lune, et seulement elle', () => {
    const full = phases.filter(p => p.phase === 'Pleine Lune');
    expect(full.length).toBe(1);
    expect(full[0].highlight).toBe(true);
    expect(full[0].name).toBe('Lune du Ver'); // nom traditionnel de mars
    for (const p of phases.filter(p => p.phase !== 'Pleine Lune')) {
      expect(p.highlight).toBe(false);
      expect(p.name).toBeUndefined();
    }
  });

  it('ordonne les phases chronologiquement', () => {
    const days = phases.map(p => p.dayNumber);
    expect([...days].sort((a, b) => a - b)).toEqual(days);
  });
});

describe('computeMoonPhasesRange', () => {
  it('groupe par mois sur l’horizon demandé (mois courant inclus)', () => {
    // La fenêtre va du jour J à J + monthsAhead mois : elle touche donc 4 mois civils.
    const groups = computeMoonPhasesRange(REF, 3);
    expect(groups.map(g => g.monthName)).toEqual(['Mars', 'Avril', 'Mai', 'Juin']);
    for (const g of groups) expect(g.phases.length).toBeGreaterThan(0);
  });

  it('traverse la frontière d’année', () => {
    const groups = computeMoonPhasesRange(new Date('2026-11-15T00:00:00Z'), 3);
    expect(groups.map(g => g.monthName)).toEqual(['Novembre', 'Décembre', 'Janvier', 'Février']);
    expect(groups.map(g => g.year)).toEqual([2026, 2026, 2027, 2027]);
  });
});

describe('computeDailyInfo', () => {
  const info = computeDailyInfo(REF);

  it('formate lever et coucher du soleil en heure de Paris', () => {
    expect(info.sunriseStr).toMatch(/^\d{2}:\d{2}$/);
    expect(info.sunsetStr).toMatch(/^\d{2}:\d{2}$/);
    expect(info.sunsetStr > info.sunriseStr).toBe(true);
  });

  it('donne une illumination lunaire cohérente avec l’icône', () => {
    expect(info.moonPercent).toBeGreaterThanOrEqual(0);
    expect(info.moonPercent).toBeLessThanOrEqual(100);
    expect(['🌑', '🌒', '🌔', '🌕', '🌖', '🌘']).toContain(info.moonIcon);
    if (info.moonPercent > 2 && info.moonPercent < 50) {
      expect(info.moonIcon).toBe(info.isWaxing ? '🌒' : '🌘');
    }
  });

  it('ne retient que des planètes connues', () => {
    const known = ['Mercure', 'Vénus', 'Mars', 'Jupiter', 'Saturne'];
    for (const name of info.visiblePlanetNames) expect(known).toContain(name);
  });
});

describe('computeEvents', () => {
  it('ne produit que des événements datés dans le mois courant', () => {
    const events = computeEvents(REF);
    expect(events.length).toBeGreaterThan(0);
    for (const e of events) expect(e.date).toMatch(/mars$/);
  });
});
