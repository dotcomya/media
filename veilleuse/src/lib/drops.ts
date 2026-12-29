/**
 * Le petit mot : une ligne qui tombe du logo à chaque ouverture de l'app, et une de plus à
 * chaque fois qu'on touche le logo. Les étapes (1 mois, 100e repas, record de dodo) passent
 * avant ; la nuit, un mot sur deux est un mot de nuit.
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
export const SIGNATURE = 'Yacine';

/** Une ligne, ou [qui la donne, la ligne] ; « moi » = mot du papa. */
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
  ['Sage-femme', 'Un nouveau-né se nourrit à la demande. Pas besoin de montre.'],
  ['Pédiatre', 'Il pousse et devient tout rouge pour un caca ? Normal, il apprend.'],
  ['Pédiatre', 'Pas de bain tous les jours : deux ou trois par semaine suffisent.'],
  ['Pédiatre', 'Mains et pieds un peu froids, c’est normal. Touche plutôt sa nuque.'],
  ['Pédiatre', 'Sur le dos, dans son lit, rien autour : le dodo le plus sûr.'],
  ['Pédiatre', 'Un peu de lait qui remonte après le repas : banal s’il grossit bien.'],
  ['Pédiatre', 'Bébé agité en fin de journée : très fréquent, et ça passe.'],
  ['Pédiatre', 'Les petits boutons du visage des premières semaines partent seuls.'],
  ['Pédiatre', 'Il louche un peu ? Normal jusqu’à 3 ou 4 mois.'],
  ['Pédiatre', 'Les sursauts en dormant, c’est le réflexe de Moro. Rien d’inquiétant.'],
  ['Pédiatre', 'Il respire vite, puis lentement en dormant : normal à cet âge.'],
  ['Pédiatre', 'Lui parler, même de tout et de rien, c’est déjà l’éveiller.'],
  ['Pédiatre', 'Pas besoin de jouets : ton visage est son jouet préféré.'],
  ['Sage-femme', 'Tétées en rafale le soir ? Classique : il fait le plein pour la nuit.'],
  ['Sage-femme', 'Accepte toutes les aides proposées. Les plats cuisinés aussi.'],
  ['Sage-femme', 'Pour la tétée : un coussin sous le bras, les épaules basses.'],
  ['Sage-femme', 'Les visites, c’est trente minutes. Et elles apportent à manger.'],
  ['Sage-femme', 'Allonge-toi au moins une fois par jour, même sans dormir.'],
  ['Sage-femme', 'Ton ventre met des semaines à redescendre. Il a fait un bébé.'],
  ['Sage-femme', 'Les sueurs de nuit des premières semaines : les hormones s’ajustent.'],
  ['Sage-femme', 'Une question, même petite ? La sage-femme est là pour ça.'],
  ['Lactation', 'Tu l’entends déglutir ? Il boit bien.'],
  ['Lactation', 'Des tétées longues au début, c’est normal. Elles raccourcissent.'],
  ['Lactation', 'Sein, biberon ou les deux : nourri et aimé, c’est l’essentiel.'],
  ['Psy', 'Les émotions en montagnes russes, au début, c’est le programme normal.'],
  ['Psy', 'Tu n’as pas à aimer chaque instant. Personne ne le fait.'],
  ['Psy', 'Écris trois lignes sur ta journée. Ta tête se vide un peu.'],
  ['Psy', 'Remplace « je dois » par « je choisis ». Ou par « plus tard ».'],
  ['Psy', 'Une pensée n’est pas un fait. Surtout à 4 h du matin.'],
  ['Psy', 'Demander de l’aide, c’est de l’organisation, pas un échec.'],
  ['Psy', 'Une main sur le cœur, l’autre sur le ventre. Trois respirations.'],
  ['Sophrologue', 'Souffle comme dans une paille, tout doucement. Trois fois.'],
  ['Sophrologue', 'Pieds bien à plat, sens le sol. Tu es là. C’est tout.'],
  ['Sophrologue', 'Bâille exprès, deux fois. Le corps comprend qu’on se pose.'],
  ['Sophrologue', 'Desserre la mâchoire. Laisse tomber les épaules. Voilà.'],
  ['Kiné', 'Pour ramasser bébé : genoux pliés, dos droit, bébé contre toi.'],
  ['Kiné', 'Pour allaiter, amène bébé à toi, pas toi à bébé.'],
  ['Kiné', 'Tousser ou éternuer ? Serre le périnée juste avant.'],
  ['Sommeil', 'Couche-toi tôt un soir cette semaine. Même à 21 h. Surtout à 21 h.'],
  ['Sommeil', 'Écran éteint dix minutes avant de dormir : on s’endort plus vite.'],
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
  'Contre toi, il sent ton cœur battre. Ça le rassure.',
  'De tout ce qu’il voit, il préfère les visages.',
  'Il serre ton doigt par réflexe. Mais il le serre quand même.',
  'Son cœur bat environ deux fois plus vite que le tien.',
  'Pas de vraies larmes avant quelques semaines : il pleure à sec.',
  'Ses rotules sont encore en cartilage. Elles durciront plus tard.',
  'Il double son poids de naissance vers 4 ou 5 mois.',
  'Le premier mois, il grandit de 3 à 4 cm.',
  'La moitié de son sommeil est agitée : c’est là que son cerveau se construit.',
  'En sommeil agité, il bouge, il grimace, il sourit. Il rêve peut-être.',
  'Il entend très bien depuis la naissance. Chante-lui, même faux.',
  'Tire-lui la langue : il essaiera peut-être de t’imiter.',
  'Au début, il voit surtout les contrastes. Et ton visage.',
  'Ses premiers « areuh » arrivent vers 2 mois.',
  'Les premiers mois, il prend environ 150 à 200 g par semaine.',
  'Son toucher est très développé : les câlins comptent double.',
  'Il reconnaît aussi la voix de son père. Enfin, il y travaille.',
  'Son cerveau double de volume la première année.',
  'Il sait déjà téter, avaler et respirer en rythme. Pas mal, pour un débutant.',
];

/** La nuit, entre 1 h et 5 h ({heure} : « 3 h 12 »). */
const NUIT: Line[] = [
  '{heure}. Club très fermé des parents réveillés.',
  'Nuit courte ? Sieste longue demain. C’est la règle.',
  '{heure}. Tu fais ça très bien, même dans le noir.',
  ['Psy', 'La nuit grossit les soucis. Au matin, ils auront rétréci.'],
  ['moi', 'Je t’aime, même à {heure}. Surtout à {heure}.'],
  '{heure}. La ville dort, bébé mange, et toi tu assures.',
  'Petite tétée de nuit, grande championne.',
  '{heure}. Un verre d’eau pour toi aussi.',
  ['Psy', 'La nuit, on ne décide rien. On verra demain.'],
  ['Sommeil', 'Lumière douce, pas d’écran fort : vous vous rendormirez plus vite.'],
  ['moi', 'Réveille-moi si tu veux. Vraiment.'],
  '{heure}. Les meilleures mamans du monde sont toutes debout.',
  ['Pédiatre', 'La nuit, on change la couche seulement si elle est sale ou très mouillée.'],
  ['moi', 'Le chou, tu es belle même à {heure}.'],
  'Il est {heure}. Ça compte double pour le karma.',
  ['Sophrologue', 'Pendant la tétée, ferme les yeux et souffle long. Tu te reposes aussi.'],
];

/** Tout ce qui peut tomber, dans un ordre tiré au sort. */
export const POOL: Drop[] = [
  ...LUI.map((text, i) => ({ id: `lui-${i}`, text, signed: true })),
  ...PRO.map((line, i) => toDrop(`pro-${i}`, line)),
  ...FAIT.map((text, i) => ({ id: `fait-${i}`, text })),
];

export const NIGHT: Drop[] = NUIT.map((line, i) => toDrop(`nuit-${i}`, line));

function toDrop(id: string, line: Line): Drop {
  if (typeof line === 'string') return { id, text: line };
  return line[0] === 'moi' ? { id, text: line[1], signed: true } : { id, from: line[0], text: line[1] };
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
