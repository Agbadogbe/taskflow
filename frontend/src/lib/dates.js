import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);
dayjs.locale('fr');

export const API_DATE = 'YYYY-MM-DD';

export function formatDate(value) {
  return value ? dayjs(value).format('D MMM YYYY') : '—';
}

export function formatDateTime(value) {
  return value ? dayjs(value).format('D MMM YYYY à HH:mm') : '—';
}

/** Texte court qui situe une échéance par rapport à aujourd'hui : « en retard de 2 j », « demain »… */
export function dueLabel(dueDate, status, now = dayjs()) {
  if (!dueDate) return null;
  if (status === 'done') return null;
  const diff = dayjs(dueDate).startOf('day').diff(now.startOf('day'), 'day');
  if (diff < 0) return `en retard de ${-diff} j`;
  if (diff === 0) return "aujourd'hui";
  if (diff === 1) return 'demain';
  return `dans ${diff} j`;
}

export const toApiDate = (d) => (d ? d.format(API_DATE) : null);
export const fromApiDate = (s) => (s ? dayjs(s, API_DATE) : null);
