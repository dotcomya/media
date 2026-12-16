import { describe, expect, it } from 'vitest';
import { ALARM_SHORTCUT, alarmUrl, androidTimerUrl, minutesUntil, shortcutUrl } from './alarm';

const now = new Date(2026, 9, 23, 18, 36).getTime();
const min = (n: number) => n * 60_000;

describe('réveil iPhone', () => {
  it('lance le raccourci « Réveil tétée » avec les minutes jusqu’au prochain repas', () => {
    const url = shortcutUrl(now + min(150), now);
    expect(url).toBe('shortcuts://run-shortcut?name=R%C3%A9veil%20t%C3%A9t%C3%A9e&input=text&text=150');
    const parsed = new URL(url);
    expect(parsed.searchParams.get('name')).toBe(ALARM_SHORTCUT);
    expect(parsed.searchParams.get('text')).toBe('150');
    expect(alarmUrl(now + min(150), now, false)).toBe(url);
  });

  it('arrondit à la minute et ne descend jamais sous 1 minute', () => {
    expect(minutesUntil(now + min(42.6), now)).toBe(43);
    expect(minutesUntil(now - min(5), now)).toBe(1);
  });
});

describe('réveil Android', () => {
  const fallback = 'https://dotcomya.github.io/media/#reveil-android';

  it('ouvre l’appli Nous 3 Réveil avec les minutes, et revient au guide si elle manque', () => {
    expect(androidTimerUrl(now + min(150), now, fallback)).toBe(
      'intent://minuteur?minutes=150#Intent;scheme=nous3;package=fr.nous3.reveil;' +
        'S.browser_fallback_url=https%3A%2F%2Fdotcomya.github.io%2Fmedia%2F%23reveil-android;end',
    );
  });

  it('même arrondi qu’à l’iPhone', () => {
    expect(androidTimerUrl(now + min(42.6), now, fallback)).toMatch(/^intent:\/\/minuteur\?minutes=43#/);
  });
});
