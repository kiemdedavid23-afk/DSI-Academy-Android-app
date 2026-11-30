/** Dates des discussions (millisecondes) : heure le jour même, sinon date complète (26/11/2026). */

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatClock(ms: number, locale: string): string {
  return new Date(ms).toLocaleTimeString(locale, {hour: '2-digit', minute: '2-digit'});
}

export function formatListTime(ms: number | null, locale: string, now = new Date()): string {
  if (ms === null) {
    return '';
  }
  const d = new Date(ms);
  return sameDay(d, now)
    ? formatClock(ms, locale)
    : d.toLocaleDateString(locale, {day: '2-digit', month: '2-digit', year: 'numeric'});
}

export type DayLabels = {today: string; yesterday: string};

/** Étiquette d'un séparateur de jours : « Aujourd'hui », « Hier » ou la date en toutes lettres. */
export function formatDayLabel(ms: number, locale: string, labels: DayLabels, now = new Date()): string {
  const d = new Date(ms);
  if (sameDay(d, now)) {
    return labels.today;
  }
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (sameDay(d, yesterday)) {
    return labels.yesterday;
  }
  return d.toLocaleDateString(locale, {day: 'numeric', month: 'long', year: 'numeric'});
}

/** Deux messages d'un même auteur envoyés à moins de cette durée se regroupent. */
export const GROUP_WINDOW_MS = 5 * 60 * 1000;
