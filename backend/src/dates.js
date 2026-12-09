/** Date locale du serveur au format AAAA-MM-JJ (les échéances sont des dates sans heure). */
export function today(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Ajoute `days` jours à une date AAAA-MM-JJ. */
export function addDays(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return today(new Date(y, m - 1, d + days));
}

/** Vrai si la chaîne est une date calendaire réelle (refuse 2025-02-30). */
export function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/** Une tâche est en retard si son échéance est passée et qu'elle n'est pas terminée. */
export function isOverdue(task, ref = today()) {
  return Boolean(task.due_date) && task.status !== 'done' && task.due_date < ref;
}
