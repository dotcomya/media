import { describe, expect, it } from 'vitest';
import { anotherDrop, dailyDrop, freshMemory, NIGHT, POOL, type DropFacts, type DropMemory } from './drops';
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
// Le mot du jour du 29 décembre déjà servi.
const seen = (memory: DropMemory) => dailyDrop(facts(), memory).memory;
// Tirage reproductible.
const seeded =
  (seed = 1) =>
  () =>
    ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

describe('petit mot du jour', () => {
  it('un seul mot par jour : le premier à l’ouverture, plus rien ensuite', () => {
    const f = facts();
    const first = dailyDrop(f, freshMemory(f), seeded());
    expect(first.drop).not.toBeNull();
    expect(dailyDrop({ ...f, now: at(2026, 12, 29, 18) }, first.memory, seeded()).drop).toBeNull();
    expect(dailyDrop({ ...f, now: at(2026, 12, 30, 8) }, first.memory, seeded()).drop).not.toBeNull();
  });

  it('jamais le même avant d’avoir tout vu, jamais deux fois de suite', () => {
    let memory: DropMemory = freshMemory(facts());
    const random = seeded(7);
    const ids: string[] = [];
    for (let i = 0; i < POOL.length * 2; i++) {
      const next = anotherDrop(memory, random);
      ids.push(next.drop.id);
      memory = next.memory;
    }
    expect(new Set(ids.slice(0, POOL.length)).size).toBe(POOL.length);
    expect(new Set(ids.slice(POOL.length)).size).toBe(POOL.length);
    expect(ids.every((id, i) => id !== ids[i - 1])).toBe(true);
  });

  it('la nuit, un mot de nuit avec l’heure, en plus de celui du jour', () => {
    const day = dailyDrop(facts({ now: at(2026, 12, 29, 0, 30) }), freshMemory(facts()), seeded()).memory;
    const night = dailyDrop(facts({ now: at(2026, 12, 29, 3, 12) }), day, () => 0);
    expect(night.drop?.id).toBe(NIGHT[0].id);
    expect(night.drop?.text).toBe('3 h 12. Club très fermé des parents réveillés.');
    expect(dailyDrop(facts({ now: at(2026, 12, 29, 4, 40) }), night.memory, () => 0).drop).toBeNull();
    // Pas le même mot de nuit deux nuits de suite.
    expect(dailyDrop(facts({ now: at(2026, 12, 30, 2) }), night.memory, () => 0).drop?.id).toBe(NIGHT[1].id);
  });

  it('les mots du papa sont signés, les conseils disent qui les donne', () => {
    expect(POOL.filter((d) => d.signed).length).toBeGreaterThan(10);
    expect(POOL.filter((d) => d.from).every((d) => !d.signed)).toBe(true);
    expect(POOL.every((d) => d.text.length <= 80)).toBe(true);
  });

  it('fête la semaine, les mois et les 100 jours, une seule fois', () => {
    const f = facts({ now: at(2026, 12, 8, 10) });
    const week = dailyDrop(f, freshMemory(f), seeded());
    expect(week.drop).toMatchObject({ id: 'j7', party: true, text: 'Lou a une semaine. Et vous, une semaine de parents.' });
    expect(dailyDrop({ ...f, now: at(2026, 12, 8, 20) }, week.memory, seeded()).drop).toBeNull();

    const month = facts({ now: at(2027, 1, 1), birthDate: '2026-12-01' });
    expect(dailyDrop(month, freshMemory(month), seeded()).drop?.text).toBe('Lou a 1 mois aujourd’hui. Bravo à vous trois.');
    const hundred = facts({ now: at(2027, 3, 11), birthDate: '2026-12-01', babyName: '' });
    expect(dailyDrop(hundred, freshMemory(hundred), seeded()).drop?.text).toBe('100 jours aujourd’hui. Ça se fête.');
  });

  it('fête le 100e repas, sans rattraper les paliers déjà passés', () => {
    const memory = freshMemory(facts({ feeds: 312 }));
    expect(dailyDrop(facts({ feeds: 499 }), seen(memory), seeded()).drop).toBeNull();
    const step = dailyDrop(facts({ feeds: 500 }), memory, seeded());
    expect(step.drop?.text).toBe('500 repas notés. Ça en fait, du lait.');
    expect(dailyDrop(facts({ feeds: 501 }), step.memory, seeded()).drop).toBeNull();
  });

  it('fête un record de dodo d’au moins 3 h, 15 min de mieux que le précédent', () => {
    const memory = seen(freshMemory(facts({ longestSleepMs: 3 * HOUR })));
    expect(dailyDrop(facts({ longestSleepMs: 3 * HOUR + 10 * MINUTE }), memory, seeded()).drop).toBeNull();
    const record = dailyDrop(facts({ longestSleepMs: 4 * HOUR + 12 * MINUTE }), memory, seeded());
    expect(record.drop?.text).toBe('Record battu : 4 h 12 de dodo d’affilée.');
    expect(dailyDrop(facts({ longestSleepMs: 4 * HOUR + 12 * MINUTE }), record.memory, seeded()).drop).toBeNull();
  });
});
