/**
 * Le petit mot du jour : une ligne qui tombe du logo à la première ouverture de la journée
 * (et une fois la nuit), et une de plus à chaque fois qu'on touche le logo.
 * Les étapes (1 mois, 100e repas, record de dodo) passent avant le mot du jour.
 */
import { formatSpan } from './format';
import { DAY, HOUR, MINUTE, startOfDay } from './time';

export interface Drop {
  /** Pour les tests et pour ne pas répéter. */
  id: string;
  text: string;
  /** Qui donne le conseil : « Sage-femme », « Pédiatre »… */
  from?: string;
  /** Mot du papa : signé. */
  signed?: boolean;
  /** Une étape à fêter. */
  party?: boolean;
}

/** Signature des mots du papa. */
export const SIGNATURE = 'moi';

type Line = string | [from: string, text: string];

/** Ses mots à lui. */
const LUI: string[] = [
  'Je t’aime, le chou. Voilà, c’est dit.',
  'Petit rappel : tu es formidable. Fin du rappel.',
  'Je t’aime plus que le café. Et en ce moment, c’est beaucoup.',
  'Rappel : tu as épousé un excellent faiseur de rots.',
  'Babe, tu es très belle en pyjama de trois jours.',
  'Mon amour, la vaisselle peut attendre. Ta sieste, non.',
  'Tu gères. Et je t’aime, ce qui ne gâche rien.',
  'Info du jour : je suis toujours fou de toi.',
  'Le chou, bois un verre d’eau. Je t’aime.',
  'Babe, tu as le droit de ne rien faire aujourd’hui.',
  'Mon amour, tu as souvent raison. Ne le répète pas.',
  'Cœur d’artichaut et toujours juste : je t’ai bien choisie.',
  'Ce bébé a de la chance. Son père aussi.',
  'Le chou, demande-moi un truc. N’importe lequel.',
  'Tu es une super maman. Je le vois tous les jours.',
  'Mon amour, une chose à la fois. Je prends le reste.',
  'Le chou, va t’allonger. C’est un ordre gentil.',
  'Mon amour, tu fais ça mieux que tu ne le crois.',
];

/** Les petites techniques des pros, en une ligne. */
const PRO: Line[] = [
  ['Sage-femme', 'Un grand verre d’eau à chaque tétée.'],
  ['Sophrologue', 'Expire plus longtemps que tu inspires. Trois fois. Voilà.'],
  ['Pédiatre', 'Les pleurs culminent vers 6 semaines. Après, ça redescend.'],
  ['Pédiatre', 'Un « chhhh » bien fort près de son oreille : ça le calme.'],
  ['Sage-femme', 'Bébé dort ? Toi aussi. La vaisselle attendra.'],
  ['Psy', 'Nomme ce que tu ressens. Ça le fait déjà baisser.'],
  ['Sage-femme', 'Dix minutes de lumière du jour le matin : vos horloges s’accordent.'],
  ['Psy', 'Que dirais-tu à ta meilleure amie ? Dis-le-toi.'],
  ['Pédiatre', 'Six couches mouillées par jour, passé la première semaine : il boit assez.'],
  ['Pédiatre', 'Le hoquet ne le gêne pas. Vraiment.'],
  ['Pédiatre', 'Il éternue ? Son nez se nettoie. Ce n’est pas un rhume.'],
  ['Pédiatre', 'Grognements et soupirs en dormant : normal, il est juste bruyant.'],
  ['Kiné', 'Pour te lever, roule d’abord sur le côté.'],
  ['Psy', 'Une chose à la fois. Juste la suivante.'],
  ['Sage-femme', 'Le peau à peau calme bébé. Et sa maman aussi.'],
  ['Psy', 'Tenir la journée, c’est déjà une journée réussie.'],
  ['Sophrologue', 'Épaules aux oreilles, cinq secondes. Relâche. Encore une fois.'],
  ['Sage-femme', 'Une main pour bébé, l’autre pour un en-cas. Mange.'],
];

/** Ce que fait ce petit être. */
const FAIT: string[] = [
  'Il voit net à 25 cm : pile la distance de ton visage pendant la tétée.',
  'Il reconnaît ta voix depuis le ventre.',
  'Il reconnaît ton odeur entre toutes.',
  'À la naissance, son estomac a la taille d’une cerise. Vers un mois, d’un œuf.',
  'Un nouveau-né dort environ 16 h par jour. En petits morceaux.',
  'Le vrai premier sourire arrive vers 6 semaines. Guette bien.',
  'Il a environ 300 os, plus que toi. Ils se soudent en grandissant.',
];

/** La nuit, entre 1 h et 5 h ({heure} : « 3 h 12 »). */
const NUIT: Line[] = [
  '{heure}. Club très fermé des parents réveillés.',
  'Nuit courte ? Sieste longue demain. C’est la règle.',
  '{heure}. Tu fais ça très bien, même dans le noir.',
  ['Psy', 'La nuit grossit les soucis. Au matin, ils auront rétréci.'],
  'Je t’aime, même à {heure}. Surtout à {heure}.',
];

/** Tout ce qui peut tomber le jour, dans un ordre tiré au sort. */
export const POOL: Drop[] = [
  ...LUI.map((text, i) => ({ id: `lui-${i}`, text, signed: true })),
  ...PRO.map((line, i) => toDrop(`pro-${i}`, line)),
  ...FAIT.map((text, i) => ({ id: `fait-${i}`, text })),
];

export const NIGHT: Drop[] = NUIT.map((line, i) => ({
  ...toDrop(`nuit-${i}`, line),
  signed: typeof line === 'string' && line.startsWith('Je '),
}));

function toDrop(id: string, line: Line): Drop {
  return typeof line === 'string' ? { id, text: line } : { id, from: line[0], text: line[1] };
}

const FEED_STEPS = [100, 250, 500, 1000, 2000];
/** Un dodo d'au moins 3 h, et au moins 15 min de mieux que le dernier fêté. */
const RECORD_MIN = 3 * HOUR;
const RECORD_STEP = 15 * MINUTE;

export interface DropFacts {
  now: number;
  babyName: string;
  /** « 2026-10-01 » */
  birthDate: string | null;
  /** Tétées et biberons notés, depuis le début. */
  feeds: number;
  /** Le plus long dodo terminé. */
  longestSleepMs: number;
}

/** Ce que ce téléphone a déjà montré (gardé entre deux ouvertures). */
export interface DropMemory {
  /** Dernier créneau servi : « <début du jour>:jour » ou « …:nuit ». */
  slot: string;
  /** Ordre du tirage en cours (indices de POOL) et prochaine position. */
  order: number[];
  next: number;
  /** Dernier mot de nuit, pour ne pas le servir deux fois de suite. */
  night: number;
  /** Étapes d'âge déjà fêtées. */
  seen: string[];
  /** Palier de repas déjà fêté (ou déjà passé quand la fonction est arrivée). */
  feeds: number;
  /** Plus long dodo déjà fêté (ou déjà connu). */
  record: number;
}

/** Première ouverture : ce qui est déjà acquis ne se fête pas en retard. */
export function freshMemory(facts: DropFacts): DropMemory {
  return { slot: '', order: [], next: 0, night: -1, seen: [], feeds: feedStep(facts.feeds), record: facts.longestSleepMs };
}

/** Le mot de cette ouverture, ou rien si ce créneau a déjà eu le sien (sauf étape à fêter). */
export function dailyDrop(facts: DropFacts, memory: DropMemory, random = Math.random): { drop: Drop | null; memory: DropMemory } {
  const slot = slotOf(facts.now);
  const step = milestone(facts, memory);
  if (step) return { drop: step.drop, memory: { ...step.memory, slot } };
  if (memory.slot === slot) return { drop: null, memory };
  if (slot.endsWith(':nuit')) {
    let i = Math.floor(random() * NIGHT.length);
    if (i === memory.night) i = (i + 1) % NIGHT.length;
    return { drop: withHour(NIGHT[i], facts.now), memory: { ...memory, slot, night: i } };
  }
  return pick({ ...memory, slot }, random);
}

/** Le logo touché : un mot de plus, sans compter dans le mot du jour. */
export function anotherDrop(memory: DropMemory, random = Math.random): { drop: Drop; memory: DropMemory } {
  return pick(memory, random);
}

function pick(memory: DropMemory, random: () => number): { drop: Drop; memory: DropMemory } {
  let { order, next } = memory;
  if (order.length !== POOL.length || next >= order.length) {
    order = shuffle(POOL.length, random, order[order.length - 1]);
    next = 0;
  }
  return { drop: POOL[order[next]], memory: { ...memory, order, next: next + 1 } };
}

/** Tout passe une fois avant de revenir ; jamais deux fois le même d'affilée. */
function shuffle(size: number, random: () => number, avoidFirst?: number): number[] {
  const a = Array.from({ length: size }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (a.length > 1 && a[0] === avoidFirst) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

function slotOf(now: number): string {
  const h = new Date(now).getHours();
  return `${startOfDay(now)}:${h >= 1 && h < 5 ? 'nuit' : 'jour'}`;
}

function withHour(drop: Drop, now: number): Drop {
  const d = new Date(now);
  const hour = `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
  return { ...drop, text: drop.text.replaceAll('{heure}', hour) };
}

function feedStep(feeds: number): number {
  return FEED_STEPS.filter((n) => n <= feeds).pop() ?? 0;
}

/** Une étape à fêter aujourd'hui : âge, nombre de repas, record de dodo. */
function milestone(facts: DropFacts, memory: DropMemory): { drop: Drop; memory: DropMemory } | null {
  const age = ageStep(facts);
  if (age && !memory.seen.includes(age.id)) {
    return { drop: { ...age, party: true }, memory: { ...memory, seen: [...memory.seen, age.id] } };
  }
  const step = feedStep(facts.feeds);
  if (step > memory.feeds) {
    return {
      drop: { id: `repas-${step}`, text: `${step} repas notés. Ça en fait, du lait.`, party: true },
      memory: { ...memory, feeds: step },
    };
  }
  const best = facts.longestSleepMs;
  if (best >= RECORD_MIN && best >= memory.record + RECORD_STEP) {
    return {
      drop: { id: 'record', text: `Record battu : ${formatSpan(best)} de dodo d’affilée.`, party: true },
      memory: { ...memory, record: best },
    };
  }
  return null;
}

function ageStep({ now, birthDate, babyName }: DropFacts): Drop | null {
  const match = birthDate && /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!match) return null;
  const [y, m, d] = match.slice(1).map(Number);
  const today = new Date(now);
  const days = Math.round((startOfDay(now) - new Date(y, m - 1, d).getTime()) / DAY);
  const months = (today.getFullYear() - y) * 12 + today.getMonth() - (m - 1);
  const name = babyName.trim();
  if (days === 7)
    return {
      id: 'j7',
      text: name
        ? `${name} a une semaine. Et vous, une semaine de parents.`
        : 'Une semaine aujourd’hui. Et une semaine de parents.',
    };
  if (days === 14) return { id: 'j14', text: 'Deux semaines. Vous êtes déjà des pros du rot.' };
  if (days === 100)
    return { id: 'j100', text: name ? `100 jours avec ${name}. Ça se fête.` : '100 jours aujourd’hui. Ça se fête.' };
  if (today.getDate() === d && months >= 1 && months <= 12) {
    const n = months === 12 ? 'un an' : `${months} mois`;
    return {
      id: `m${months}`,
      text: name
        ? `${name} a ${n} aujourd’hui. Bravo à vous trois.`
        : `${n[0].toUpperCase()}${n.slice(1)} aujourd’hui. Bravo à vous trois.`,
    };
  }
  return null;
}
