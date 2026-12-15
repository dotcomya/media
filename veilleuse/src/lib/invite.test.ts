import { describe, expect, it } from 'vitest';
import { inviteFrom, inviteUrl } from './invite';

describe('lien d’invitation', () => {
  it('contient le code famille, et se relit', () => {
    const url = inviteUrl('K7QM-2XRP-HW4D', 'https://dotcomya.github.io/media/');
    expect(url).toBe('https://dotcomya.github.io/media/#rejoindre=K7QM-2XRP-HW4D');
    expect(inviteFrom(new URL(url).hash)).toBe('K7QM-2XRP-HW4D');
  });

  it('accepte un code en minuscules ou sans tirets, refuse un code invalide', () => {
    expect(inviteFrom('#rejoindre=k7qm2xrphw4d')).toBe('K7QM-2XRP-HW4D');
    expect(inviteFrom('#rejoindre=ABC')).toBeNull();
    expect(inviteFrom('')).toBeNull();
  });
});
