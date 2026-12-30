/**
 * Le petit mot : un mot d'amour qui tombe du logo à chaque ouverture de l'app, et un de plus à
 * chaque fois qu'on touche le logo. Les étapes (1 mois, 100e repas, record de dodo) passent
 * avant ; la nuit, un mot sur deux est un mot de nuit. Tous signés.
 */
import { formatSpan } from './format';
import { DAY, HOUR, MINUTE, startOfDay } from './time';

export interface Drop {
  /** Pour les tests et pour ne pas répéter. */
  id: string;
  text: string;
  /** Une étape à fêter. */
  party?: boolean;
}

/** La signature, sous chaque mot. */
export const SIGNATURE = 'Yacine';

/** Ses mots d'amour et ses attentions. */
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
  'Babe, tu es mon humain préféré. Bébé est ex æquo.',
  'Le chou, tu as le droit d’être fatiguée et géniale à la fois.',
  'Je t’aime. Je l’écris ici parce que tu as les mains prises.',
  'Babe, tes cernes sont jolies. Mais va dormir quand même.',
  'Le chou, ton instinct est bon. Écoute-le.',
  'Mon amour, on rira de tout ça dans un an. Promis.',
  'Je t’aime comme au premier jour. Avec moins de sommeil.',
  'Tu pleures devant les pubs et tu as toujours raison. Parfait.',
  'Le chou, si tu lis ceci, tu as droit à un câlin. Réclame-le.',
  'Mon amour, ce soir c’est moi qui choisis le resto. Enfin, le livreur.',
  'Babe, tu fais une maman incroyable. Et une femme pas mal non plus.',
  'Le chou, souffle. Tu n’as rien à réussir aujourd’hui.',
  'Je suis fier de toi. Je te le redirai en vrai.',
  'Mon amour, ton cœur d’artichaut, c’est ce que je préfère chez toi.',
  'Babe, appelle-moi pour rien. J’adore les appels pour rien.',
  'Le chou, les messages des autres peuvent attendre.',
  'Je t’aime. C’est le seul message qui n’attend pas de réponse.',
  'Mon amour, tu es la personne la plus juste que je connaisse.',
  'Babe, on fait une sacrée équipe. Toi surtout.',
  'Le chou, la douche d’abord. Le monde attendra dix minutes.',
  'Je t’aime en pyjama, en jogging, en larmes et en fou rire.',
  'Babe, tu viens sûrement de faire un truc génial. Comme d’hab.',
  'Le chou, ton sourire fatigué reste mon préféré.',
  'Je t’aime un peu plus à chaque couche changée. Ça fait beaucoup.',
  'Babe, c’est normal de ne pas tout savoir. Personne ne sait.',
  'Le chou, tu es plus forte que tu ne le sens.',
  'Mon amour, demain je me lève en premier. Rappelle-le-moi.',
  'Le chou, tu as le droit de dire non aux visites.',
  'Babe, je pense à toi. Là, maintenant.',
  'Le chou, rien ne presse. Sauf peut-être un câlin.',
  'Mon amour, tu ressens tout très fort. C’est pour ça qu’il est si bien.',
  'Je t’aime, mon amour. Même quand tu me dis de baisser d’un ton.',
  // Attentions
  'Le chou, un grand verre d’eau à chaque tétée. C’est moi qui te le dis.',
  'Mon amour, mange un petit truc. Pour moi.',
  'Babe, cale bien ton dos, un coussin sous le bras. Tu le mérites.',
  'Le chou, dix minutes dehors te feront du bien. Je t’aime.',
  'Mon amour, ferme les yeux deux minutes. Je suis là.',
  'Babe, desserre les épaules. Voilà. Je t’aime.',
  'Le chou, tu n’as rien à prouver à personne. Surtout pas à moi.',
  'Mon amour, pose le téléphone et souffle un peu. Après ce mot.',
  'Babe, ce soir, le dîner, c’est pour moi.',
  'Le chou, respire. Long, plus long. Voilà. Je t’aime.',
  'Mon amour, tu as le droit de pleurer. Je suis là pour les câlins.',
  'Babe, dis-moi ce dont tu as besoin. Je m’en occupe.',
  'Le chou, couche-toi tôt ce soir. Je prends le premier réveil.',
  'Mon amour, prends ton temps. Rien ne presse ici.',
  'Babe, un bain chaud ce soir ? Je garde bébé.',
  'Le chou, aujourd’hui tu fais ce que tu peux. Et c’est parfait.',
  'Mon amour, ne réponds à personne. Sauf à moi, si tu veux.',
  'Babe, tes besoins comptent aussi. Beaucoup.',
  'Le chou, une sieste maintenant, c’est un cadeau pour nous trois.',
  'Mon amour, si c’est dur, dis-le-moi. On porte ça à deux.',
  'Le chou, tu as le droit de prendre du temps pour toi. Sans culpabiliser.',
  'Mon amour, donne-moi un peu de ce qui pèse. Je suis là pour ça.',
  'Babe, aujourd’hui, sois douce avec toi. Comme tu l’es avec nous.',
  'Mon amour, viens, massage des pieds ce soir. C’est réservé.',
  'Le chou, je te garde la meilleure place sur le canapé.',
  'Babe, ce soir, câlin canapé. Obligatoire.',
  'Mon amour, prends soin de toi comme tu prends soin de bébé.',
  'Le chou, tes larmes sont les bienvenues. Mes bras aussi.',
  // Je t'aime
  'Je t’aime, babe. Simplement.',
  'Le chou, tu es ma personne préférée. Depuis le début.',
  'Mon amour, te regarder avec bébé, c’est mon moment préféré.',
  'Le chou, merci pour tout ce que tu fais et que personne ne voit.',
  'Mon amour, je te trouve belle. Là, tout de suite, comme tu es.',
  'Babe, tu es ma meilleure décision.',
  'Je t’aime, le chou. Ça ne change pas avec les nuits courtes.',
  'Mon amour, tu es la plus douce des mamans. Et la plus drôle.',
  'Babe, ton rire me manque quand tu dors. Mais dors.',
  'Mon amour, tu me rends meilleur. Sans faire exprès.',
  'Babe, je t’aime pour ton cœur immense. Et pour tout le reste.',
  'Le chou, je veux être ton endroit calme. Appuie-toi.',
  'Mon amour, j’aime ta façon de regarder bébé.',
  'Babe, tendre et juste à la fois : je ne connais personne comme toi.',
  'Le chou, je t’aime quand tu doutes aussi. Surtout quand tu doutes.',
  'Mon amour, notre famille commence par toi.',
  'Babe, tu as un cœur gros comme ça. Bébé a de la chance d’être dedans.',
  'Je t’aime. C’est tout. C’est déjà beaucoup.',
  'Mon amour, tu es mon équipe préférée. Pour toujours.',
  'Babe, je repense à notre premier rendez-vous. Regarde où on en est.',
  'Le chou, je t’aime plus que le silence d’un bébé qui dort. C’est énorme.',
  'Mon amour, tes câlins réparent tout. Ceux de bébé aussi, maintenant.',
  'Babe, merci de nous aimer si fort, bébé et moi.',
  'Le chou, tu es émue pour un rien. C’est pour ça que je t’aime.',
  'Mon amour, je te choisirais encore. Tous les jours.',
  'Babe, ta patience m’impressionne. Ta douceur aussi.',
  'Le chou, à côté de toi, je me sens capable de tout.',
  'Mon amour, je t’envoie un câlin. Il arrive dans trois secondes.',
  'Babe, ce mot est un bisou. Sur le front.',
  'Mon amour, je suis fier d’être ton mari.',
  'Babe, tu es mon point fixe, même quand tout bouge.',
  'Le chou, tu n’as jamais été aussi belle. Je le pense vraiment.',
  'Mon amour, tendre et solide à la fois : mon genre préféré.',
  'Babe, je t’aime avec ou sans shampoing du jour.',
  'Le chou, tu as fait un bébé. Tu peux tout faire.',
  'Mon amour, j’aime notre vie à trois. Grâce à toi.',
  'Babe, tu es exactement la maman que j’espérais pour nos enfants.',
  'Le chou, tu as le plus beau cœur que je connaisse.',
  'Mon amour, merci. Pour aujourd’hui, pour hier, pour demain.',
  'Babe, je t’aime. Ne lève pas les yeux au ciel.',
  'Le chou, tu as le droit d’être fragile. Je suis solide pour deux.',
  'Mon amour, je sais que c’est dur. Je sais aussi que tu es géniale.',
  'Le chou, je pense à toi. Tout le temps, en fait.',
  'Mon amour, j’aime ta voix quand tu parles à bébé.',
  'Babe, tes berceuses sont meilleures que n’importe quelle playlist.',
  'Le chou, j’adore tes « chhhh ». Même moi, ils me calment.',
  'Babe, tu as droit à un « bravo » par heure. Bravo.',
  'Mon amour, jamais été aussi amoureux. Ni aussi crevé. Bon combo.',
  'Babe, ton intuition de maman m’épate chaque jour.',
  'Le chou, tu as un talent fou pour aimer.',
  'Mon amour, je t’aime de la pointe des cheveux au bout des chaussons.',
  'Babe, si tu doutes, relis ce mot : tu es formidable.',
  'Le chou, tu n’es jamais seule. Jamais.',
  'Mon amour, j’adore te voir maman. Ça te va si bien.',
  'Babe, ta douceur avec bébé, je pourrais la regarder des heures.',
  'Le chou, on va y arriver. On y arrive déjà.',
  'Mon amour, tu es la plus juste. Même quand tu as tort. Ah non, jamais.',
  'Babe, je t’aime fort. Comme un bébé qui serre un doigt.',
  'Le chou, ton cœur d’artichaut a assez de feuilles pour nous trois.',
  'Babe, garde-moi le dernier câlin de la journée.',
  'Le chou, je t’aime comme tu es, là, maintenant.',
  'Mon amour, tu mérites des fleurs tous les jours. Je note.',
  'Babe, tu es mon plus beau oui.',
  'Mon amour, tu es une maman merveilleuse. Je te le dirai cent fois.',
  'Babe, tu as un sourire qui répare mes journées.',
  'Le chou, je t’aime plus fort que les pleurs de 18 h.',
  'Mon amour, je suis là. Aujourd’hui, demain, et pour les couches de 4 h.',
  'Babe, tu es belle. Même avec du lait sur le tee-shirt.',
  'Le chou, ta tendresse est ce qu’il y a de plus beau dans cette maison.',
  'Mon amour, un jour bébé saura sa chance. Moi, je la connais déjà.',
  'Babe, toujours la plus belle de la pièce. Même en peignoir.',
  'Le chou, je suis ton fan numéro un. Bébé, numéro deux.',
  'Le chou, tu es plus qu’assez. Toujours.',
  'Mon amour, je ne te le dis pas assez : merci.',
  'Babe, tu fais de notre maison un endroit doux.',
  'Le chou, tu deviens une maman géniale. C’est déjà fait, en fait.',
];

/** La nuit, entre 1 h et 5 h ({heure} : « 3 h 12 »). */
const NUIT: string[] = [
  'Je t’aime, même à {heure}. Surtout à {heure}.',
  'Réveille-moi si tu veux. Vraiment.',
  'Le chou, tu es belle même à {heure}.',
  '{heure}. Tu fais ça très bien, même dans le noir.',
  '{heure}. Je suis à côté, même endormi. Je t’aime.',
  'Mon amour, {heure}, tu assures. Moi, je ronfle. Pardon.',
  'Le chou, {heure} : un verre d’eau pour toi aussi.',
  'Babe, à {heure}, tu es la plus courageuse de la maison.',
  'Mon amour, la nuit passera. Mon amour pour toi, non.',
  'Le chou, ferme les yeux pendant la tétée. Je veille avec toi.',
  '{heure}. Petite tétée de nuit, grande championne. Je t’aime.',
  'Babe, nuit courte ? Demain, sieste longue. Je m’en charge.',
  'Le chou, les soucis de la nuit rétrécissent au matin. Je t’aime.',
  'Mon amour, {heure}. Si tu veux un câlin, secoue-moi.',
  'Babe, j’aime nos fous rires du milieu de la nuit.',
  'Le chou, {heure} et toujours aussi douce. Comment tu fais ?',
  'Mon amour, la nuit, on ne décide rien. On se fait un câlin.',
  '{heure}. Club très fermé des parents réveillés. Tu es la présidente.',
];

/** Tout ce qui peut tomber, dans un ordre tiré au sort. */
export const POOL: Drop[] = LUI.map((text, i) => ({ id: `lui-${i}`, text }));

export const NIGHT: Drop[] = NUIT.map((text, i) => ({ id: `nuit-${i}`, text }));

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
  /** Tirage en cours dans POOL : ordre et prochaine position. */
  order: number[];
  next: number;
  /** Même chose pour les mots de nuit. */
  nightOrder: number[];
  nightNext: number;
  /** Le dernier mot était un mot de nuit (la nuit, on alterne). */
  lastNight: boolean;
  /** Étapes d'âge déjà fêtées. */
  seen: string[];
  /** Palier de repas déjà fêté (ou déjà passé quand la fonction est arrivée). */
  feeds: number;
  /** Plus long dodo déjà fêté (ou déjà connu). */
  record: number;
}

/** Première ouverture : ce qui est déjà acquis ne se fête pas en retard. */
export function freshMemory(facts: DropFacts): DropMemory {
  return {
    order: [],
    next: 0,
    nightOrder: [],
    nightNext: 0,
    lastNight: false,
    seen: [],
    feeds: feedStep(facts.feeds),
    record: facts.longestSleepMs,
  };
}

/** Le mot de cette ouverture : une étape à fêter d'abord, sinon un mot (de nuit une fois sur deux, la nuit). */
export function openingDrop(facts: DropFacts, memory: DropMemory, random = Math.random): { drop: Drop; memory: DropMemory } {
  const step = milestone(facts, memory);
  if (step) return step;
  const h = new Date(facts.now).getHours();
  if (h >= 1 && h < 5 && !memory.lastNight) {
    const [i, nightOrder, nightNext] = draw(memory.nightOrder, memory.nightNext, NIGHT.length, random);
    return { drop: withHour(NIGHT[i], facts.now), memory: { ...memory, nightOrder, nightNext, lastNight: true } };
  }
  return anotherDrop(memory, random);
}

/** Un mot du tirage (aussi quand on touche le logo). */
export function anotherDrop(memory: DropMemory, random = Math.random): { drop: Drop; memory: DropMemory } {
  const [i, order, next] = draw(memory.order, memory.next, POOL.length, random);
  return { drop: POOL[i], memory: { ...memory, order, next, lastNight: false } };
}

/** Tout passe une fois avant de revenir ; jamais deux fois le même d'affilée. */
function draw(order: number[], next: number, size: number, random: () => number): [number, number[], number] {
  if (!Array.isArray(order) || order.length !== size || !(next < size)) {
    const last = Array.isArray(order) ? order[order.length - 1] : undefined;
    order = Array.from({ length: size }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order.length > 1 && order[0] === last) [order[0], order[1]] = [order[1], order[0]];
    next = 0;
  }
  return [order[next], order, next + 1];
}

function withHour(drop: Drop, now: number): Drop {
  const d = new Date(now);
  const hour = `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
  return { ...drop, text: drop.text.replaceAll('{heure}', hour) };
}

function feedStep(feeds: number): number {
  return FEED_STEPS.filter((n) => n <= feeds).pop() ?? 0;
}

/** Une étape à fêter : âge (le jour même), nombre de repas, record de dodo. Chacune une fois. */
function milestone(facts: DropFacts, memory: DropMemory): { drop: Drop; memory: DropMemory } | null {
  const age = ageStep(facts);
  if (age && !memory.seen.includes(age.id)) {
    return { drop: { ...age, party: true }, memory: { ...memory, seen: [...memory.seen, age.id] } };
  }
  const step = feedStep(facts.feeds);
  if (step > memory.feeds) {
    return {
      drop: { id: `repas-${step}`, text: `${step} repas notés. Merci pour chacun, mon amour.`, party: true },
      memory: { ...memory, feeds: step },
    };
  }
  const best = facts.longestSleepMs;
  if (best >= RECORD_MIN && best >= memory.record + RECORD_STEP) {
    return {
      drop: {
        id: 'record',
        text: `Record : ${formatSpan(best)} de dodo d’affilée. J’espère que tu en as profité, le chou.`,
        party: true,
      },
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
        ? `${name} a une semaine. Et toi, une semaine de maman formidable.`
        : 'Une semaine de maman formidable. Je t’aime.',
    };
  if (days === 14) return { id: 'j14', text: 'Deux semaines de maman. Déjà une pro. Je t’aime.' };
  if (days === 100)
    return {
      id: 'j100',
      text: name ? `100 jours avec ${name}. 100 jours que tu m’épates.` : '100 jours aujourd’hui. 100 jours que tu m’épates.',
    };
  if (today.getDate() === d && months >= 1 && months <= 12) {
    const n = months === 12 ? 'un an' : `${months} mois`;
    return {
      id: `m${months}`,
      text: name
        ? `${name} a ${n} aujourd’hui. Merci pour chacun de ces jours, mon amour.`
        : `${n[0].toUpperCase()}${n.slice(1)} aujourd’hui. Merci pour chacun de ces jours, mon amour.`,
    };
  }
  return null;
}
