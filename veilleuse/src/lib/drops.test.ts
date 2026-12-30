import { describe, expect, it } from 'vitest';
import { anotherDrop, freshMemory, NIGHT, openingDrop, POOL, type DropFacts, type DropMemory } from './drops';
import { HOUR, MINUTE } from './time';

const at = (y: number, m: number, d: number, h = 9, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const facts = (over: Partial<DropFacts> = {}): DropFacts => ({
  now: at(2026, 12, 29),
  babyName: 'Lou',
  birthDate: '2026-12-01',
  feeds: 40,
  longestSleepMs: 2 * HOUR,
  ...over,
});
// Tirage reproductible.
const seeded =
  (seed = 1) =>
  () =>
    ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

describe('petit mot d’amour', () => {
  it('un mot à chaque ouverture, jamais le même avant d’avoir tout vu, jamais deux fois de suite', () => {
    let memory: DropMemory = freshMemory(facts());
    const random = seeded(7);
    const ids: string[] = [];
    for (let i = 0; i < POOL.length * 2; i++) {
      const next = openingDrop(facts(), memory, random);
      ids.push(next.drop.id);
      memory = next.memory;
    }
    expect(new Set(ids.slice(0, POOL.length)).size).toBe(POOL.length);
    expect(new Set(ids.slice(POOL.length)).size).toBe(POOL.length);
    expect(ids.every((id, i) => id !== ids[i - 1])).toBe(true);
  });

  it('toucher le logo tire dans le même sac', () => {
    const first = openingDrop(facts(), freshMemory(facts()), seeded(3));
    const logo = anotherDrop(first.memory, seeded(3));
    expect(logo.drop.id).not.toBe(first.drop.id);
    expect(logo.memory.next).toBe(2);
  });

  it('la nuit, un mot sur deux est un mot de nuit, avec l’heure', () => {
    const night = facts({ now: at(2026, 12, 29, 3, 12) });
    const first = openingDrop(night, freshMemory(night), () => 0);
    expect(NIGHT.map((d) => d.id)).toContain(first.drop.id);
    expect(first.drop.text).not.toContain('{heure}');
    const second = openingDrop(night, first.memory, () => 0);
    expect(POOL.map((d) => d.id)).toContain(second.drop.id);
    const third = openingDrop(night, second.memory, () => 0);
    expect(NIGHT.map((d) => d.id)).toContain(third.drop.id);
    expect(third.drop.id).not.toBe(first.drop.id);
    expect(NIGHT.find((d) => d.text.startsWith('{heure}. Club'))).toBeDefined();
    expect(openingDrop(facts({ now: at(2026, 12, 29, 6) }), freshMemory(night), () => 0).drop.id).toMatch(/^lui-/);
  });

  it('que des mots d’amour, nombreux, courts, tous différents', () => {
    expect(POOL.length).toBeGreaterThanOrEqual(150);
    expect(NIGHT.length).toBeGreaterThanOrEqual(15);
    expect([...POOL, ...NIGHT].every((d) => d.text.length <= 80)).toBe(true);
    expect(new Set([...POOL, ...NIGHT].map((d) => d.text)).size).toBe(POOL.length + NIGHT.length);
  });

  it('fête la semaine, les mois et les 100 jours, une seule fois', () => {
    const f = facts({ now: at(2026, 12, 8, 10) });
    const week = openingDrop(f, freshMemory(f), seeded());
    expect(week.drop).toMatchObject({
      id: 'j7',
      party: true,
      text: 'Lou a une semaine. Et toi, une semaine de maman formidable.',
    });
    expect(openingDrop({ ...f, now: at(2026, 12, 8, 20) }, week.memory, seeded()).drop.party).toBeFalsy();

    const month = facts({ now: at(2027, 1, 1), birthDate: '2026-12-01' });
    expect(openingDrop(month, freshMemory(month), seeded()).drop.text).toBe(
      'Lou a 1 mois aujourd’hui. Merci pour chacun de ces jours, mon amour.',
    );
    const hundred = facts({ now: at(2027, 3, 11), birthDate: '2026-12-01', babyName: '' });
    expect(openingDrop(hundred, freshMemory(hundred), seeded()).drop.text).toBe(
      '100 jours aujourd’hui. 100 jours que tu m’épates.',
    );
  });

  it('fête le 100e repas, sans rattraper les paliers déjà passés', () => {
    const memory = freshMemory(facts({ feeds: 312 }));
    expect(openingDrop(facts({ feeds: 499 }), memory, seeded()).drop.party).toBeFalsy();
    const step = openingDrop(facts({ feeds: 500 }), memory, seeded());
    expect(step.drop.text).toBe('500 repas notés. Merci pour chacun, mon amour.');
    expect(openingDrop(facts({ feeds: 501 }), step.memory, seeded()).drop.party).toBeFalsy();
  });

  it('fête un record de dodo d’au moins 3 h, 15 min de mieux que le précédent', () => {
    const memory = freshMemory(facts({ longestSleepMs: 3 * HOUR }));
    expect(openingDrop(facts({ longestSleepMs: 3 * HOUR + 10 * MINUTE }), memory, seeded()).drop.party).toBeFalsy();
    const record = openingDrop(facts({ longestSleepMs: 4 * HOUR + 12 * MINUTE }), memory, seeded());
    expect(record.drop.text).toBe('Record : 4 h 12 de dodo d’affilée. J’espère que tu en as profité, le chou.');
    expect(openingDrop(facts({ longestSleepMs: 4 * HOUR + 12 * MINUTE }), record.memory, seeded()).drop.party).toBeFalsy();
  });
});
