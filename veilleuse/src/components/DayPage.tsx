import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ANDROID_MISSING_HASH, alarmUrl, openAlarm } from '../lib/alarm';
import { formatClock, formatIn, formatShortSpan, formatSpan } from '../lib/format';
import { dayStats, nextFeedByEntry, sleepInDay } from '../lib/summary';
import { isAndroid, isIOS } from '../lib/platform';
import { MINUTE } from '../lib/time';
import { TAGS, feedBadge, isFeed, type Entry, type Sleep, type View } from '../model';
import { currentSleep, updateSettings, useAppState } from '../store';
import { useDay } from '../useDay';
import { AlarmInfoSheet } from './AlarmInfoSheet';
import { AlarmSheet, restartGuide } from './AlarmSheet';
import { DayBilan } from './DayBilan';
import { Composer } from './Composer';
import { DayStrip } from './DayStrip';
import { EntrySheet } from './EntrySheet';
import { Icon } from './Icon';
import { DropCard, useDrops } from './Drop';
import { LogoMark, Wordmark } from './Logo';
import { SleepBilan, SleepDay, useSleepBilan } from './SleepDay';
import { SleepZone } from './SleepZone';
import { SleepSheet } from './SleepSheet';
import { TabBar } from './TabBar';
import { Emoji } from './Tag';
import { TimerSheet } from './TimerSheet';
import { ToastSlot } from './Toast';

/**
 * Une ligne = un moment avec bébé : l'heure, ce qui s'est passé, et l'heure du
 * prochain repas à ce moment-là (dernière tétée ou dernier biberon + 2 h 30).
 */
interface Props {
  onOpenSettings: () => void;
  onOpenWeek: () => void;
  onOpenWeight: () => void;
}

export function DayPage({ onOpenSettings, onOpenWeek, onOpenWeight }: Props) {
  const day = useDay();
  const { settings, sync, profile, sleeps } = useAppState();
  const drops = useDrops(settings.drops);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [editingSleep, setEditingSleep] = useState<Sleep | null>(null);
  // Ni iPhone ni Android (ordinateur…) : on explique comment régler le réveil soi-même.
  const [infoAt, setInfoAt] = useState<number | null>(null);
  // Vrai minuteur de l'Horloge : par Raccourcis sur iPhone, par l'appli Nous 3 Réveil sur Android.
  const canAlarm = isIOS() || isAndroid();
  // Heure pour laquelle afficher le guide de l'alarme (premier réglage), sinon null.
  const [guideAt, setGuideAt] = useState<number | null>(null);
  // Un minuteur lancé plus tôt tourne encore : on montre comment l'arrêter avant d'en lancer un autre.
  const [conflict, setConflict] = useState<{ previous: number; at: number } | null>(null);
  const interval = profile.feedIntervalMin * MINUTE;
  const nextById = useMemo(() => nextFeedByEntry(day.entries, interval), [day.entries, interval]);
  // Bilan du jour affiché : repas et couches.
  const stats = useMemo(() => dayStats(day.entries, day.day), [day.entries, day.day]);
  // Onglet ouvert (gardé d'une ouverture à l'autre) : les repas, ou les dodos.
  const view: View = settings.view;
  const sleepBilan = useSleepBilan(sleeps, day.day, day.now);
  // La ligne la plus récente, tous jours confondus : c'est elle qui dit quand nourrir bébé maintenant.
  const latestId = useMemo(
    () => day.entries.reduce<Entry | null>((latest, e) => (!latest || e.at > latest.at ? e : latest), null)?.id,
    [day.entries],
  );
  // Heure du prochain repas maintenant ; l'alarme n'a de sens que si elle est à venir.
  const nextAt = latestId ? nextById.get(latestId) : undefined;
  const alarmAt = nextAt !== undefined && nextAt > day.now ? nextAt : undefined;

  // Le minuteur précédent sonnera encore (à une autre heure) : il faudra l'arrêter à la main.
  const pendingTimer = (at: number): number | null => {
    const previous = settings.timerUntil;
    return previous !== null && previous > Date.now() + MINUTE && Math.abs(previous - at) > MINUTE ? previous : null;
  };
  const startAlarm = (at: number) => {
    if (!settings.alarmReady) return setGuideAt(at);
    const previous = pendingTimer(at);
    if (previous !== null) return setConflict({ previous, at });
    openAlarm(at);
    updateSettings({ timerUntil: at });
  };

  // Après chaque tétée ou biberon : réveil au prochain repas, dans le même appui que « Valider ».
  const onLogged = (entry: Entry) => {
    const at = entry.at + interval;
    // Saisie en retard dont le prochain repas est déjà passé : pas de réveil.
    if (!canAlarm || !isFeed(entry) || !settings.autoAlarm || at <= Date.now()) return;
    startAlarm(at);
  };
  const syncWarn = sync.status === 'offline' || sync.status === 'error';

  // Sous chaque onglet, ce qui se passe de l'autre côté : une tétée en cours, bébé qui dort.
  // (L'heure exacte à l'affichage, comme le chrono : un dodo lancé il y a 15 min affiche 15 min.)
  const exactNow = Date.now();
  const asleep = currentSleep(sleeps);
  const todaySleep = sleepInDay(sleeps, day.strip.today, exactNow);
  const repasNote = settings.activeFeed ? `tétée · ${formatSpan(exactNow - settings.activeFeed.startedAt)}` : null;
  const dodoNote = asleep
    ? `dort · ${formatSpan(exactNow - asleep.at)}`
    : todaySleep
      ? `${formatShortSpan(todaySleep)} au total`
      : null;

  // Chrome est revenu ici faute de trouver l'appli Nous 3 Réveil : on rouvre son installation.
  // (À l'ouverture, ou sans rechargement quand seule la fin de l'adresse change.)
  const nextAlarm = useRef(alarmAt ?? 0);
  nextAlarm.current = alarmAt ?? Date.now() + interval;
  useEffect(() => {
    const appMissing = () => {
      if (location.hash !== ANDROID_MISSING_HASH) return;
      history.replaceState(null, '', `${location.pathname}${location.search}`);
      restartGuide();
      updateSettings({ alarmReady: false });
      setGuideAt(nextAlarm.current);
    };
    appMissing();
    window.addEventListener('hashchange', appMissing);
    return () => window.removeEventListener('hashchange', appMissing);
  }, []);

  return (
    <>
      <header class="topbar">
        <button type="button" class="topbar-brand" aria-label="Nous 3" onClick={drops.more}>
          <span class={drops.hop ? 'brand-hop is-hop' : 'brand-hop'} key={drops.hop}>
            <LogoMark size={34} />
          </span>
          <Wordmark />
        </button>
        {alarmAt !== undefined &&
          (!canAlarm ? (
            <button
              type="button"
              class="head-pill head-alarm"
              aria-label={`Prochain repas à ${formatClock(alarmAt)}`}
              onClick={() => setInfoAt(alarmAt)}
            >
              <Icon name="alarm" size={17} />
              {formatClock(alarmAt)}
            </button>
          ) : settings.alarmReady && pendingTimer(alarmAt) === null ? (
            // Lien direct : sur iPhone, c'est le plus sûr pour ouvrir Raccourcis.
            <a
              class="head-pill head-alarm"
              href={alarmUrl(alarmAt)}
              aria-label={`Réveil à ${formatClock(alarmAt)}`}
              onClick={() => updateSettings({ timerUntil: alarmAt })}
            >
              <Icon name="alarm" size={17} />
              {formatClock(alarmAt)}
            </a>
          ) : (
            <button
              type="button"
              class="head-pill head-alarm"
              aria-label={`Réveil à ${formatClock(alarmAt)}`}
              onClick={() => startAlarm(alarmAt)}
            >
              <Icon name="alarm" size={17} />
              {formatClock(alarmAt)}
            </button>
          ))}
        <button type="button" class="head-icon" aria-label="Courbe de poids" onClick={onOpenWeight}>
          <Icon name="growth" size={18} />
        </button>
        <button type="button" class="head-icon" aria-label="Réglages" onClick={onOpenSettings}>
          <Icon name="settings" size={18} />
          {/* Partage actif : point vert ; serveur injoignable : point jaune (détail dans Réglages). */}
          {sync.family && <span class={`head-dot${syncWarn ? ' is-warn' : ''}`} />}
        </button>
        {drops.shown && (
          <DropCard key={drops.shown.n} drop={drops.shown.drop} leaving={drops.shown.leaving} onClose={drops.hide} />
        )}
      </header>

      <div class="day-title">
        <h1>{day.title}</h1>
        {view === 'repas' ? <DayBilan stats={stats} onOpen={onOpenWeek} /> : <SleepBilan {...sleepBilan} onOpen={onOpenWeek} />}
      </div>

      <DayStrip {...day.strip} marked={day.marked[view]} />

      {view === 'dodo' ? (
        <SleepDay day={day.day} sleeps={sleeps} now={exactNow} isToday={day.isToday} swipe={day.swipe} onEdit={setEditingSleep} />
      ) : (
        <div class="log" {...day.swipe}>
          <div class="log-row log-head" aria-hidden="true">
            <span>Heure</span>
            <span>Quoi</span>
            <span>Prochain repas</span>
          </div>
          <div class="log-body">
            {day.list.length ? (
              day.list.map((entry) => {
                const next = nextById.get(entry.id);
                const current = entry.id === latestId;
                const late = next !== undefined && day.now >= next;
                return (
                  <button
                    type="button"
                    key={entry.id}
                    class={`log-row${current ? ' is-current' : ''}${current && late ? ' is-late' : ''}`}
                    onClick={() => setEditing(entry)}
                  >
                    <span class="log-time">{formatClock(entry.at)}</span>
                    <span class="slots">
                      {TAGS.map((tag) => (
                        <span key={tag} class="slot">
                          {entry.tags.includes(tag) && <Emoji tag={tag} />}
                          {tag === 'bottle' && entry.ml && <small class="slot-ml">{entry.ml}</small>}
                          {tag === 'feed' && feedBadge(entry) && <small class="slot-ml">{feedBadge(entry)}</small>}
                        </span>
                      ))}
                    </span>
                    <span class="log-next">
                      {next === undefined ? (
                        <small>—</small>
                      ) : (
                        <>
                          <strong>{formatClock(next)}</strong>
                          {current && (
                            <small>{late ? `en retard de ${formatSpan(day.now - next)}` : formatIn(next - day.now)}</small>
                          )}
                        </>
                      )}
                    </span>
                  </button>
                );
              })
            ) : (
              <p class="empty">{day.isToday ? "Rien pour l'instant aujourd'hui." : "Rien d'enregistré ce jour-là."}</p>
            )}
          </div>
        </div>
      )}

      <div class="bottom">
        <div class="toast-anchor">
          <ToastSlot />
        </div>
        {!day.isToday ? (
          <button type="button" class="action action-wide" onClick={day.backToToday}>
            Revenir à aujourd'hui
            <Icon name="next" size={22} />
          </button>
        ) : view === 'repas' ? (
          <Composer onLogged={onLogged} />
        ) : (
          <SleepZone />
        )}
        <TabBar
          view={view}
          onChange={(next) => next !== view && updateSettings({ view: next })}
          repasNote={repasNote}
          dodoNote={dodoNote}
          asleep={asleep !== null}
        />
      </div>

      {editing && <EntrySheet entry={editing} onClose={() => setEditing(null)} />}
      {editingSleep && <SleepSheet sleep={editingSleep} onClose={() => setEditingSleep(null)} />}
      {infoAt !== null && <AlarmInfoSheet at={infoAt} onClose={() => setInfoAt(null)} />}
      {guideAt !== null && <AlarmSheet at={guideAt} onClose={() => setGuideAt(null)} />}
      {conflict && <TimerSheet {...conflict} onClose={() => setConflict(null)} />}
    </>
  );
}
