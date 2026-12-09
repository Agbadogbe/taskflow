export const STATUS = {
  todo: { label: 'À faire', color: 'default' },
  in_progress: { label: 'En cours', color: 'processing' },
  done: { label: 'Terminée', color: 'success' },
};

export const PRIORITY = {
  high: { label: 'Élevée', color: 'red' },
  normal: { label: 'Normale', color: 'blue' },
  low: { label: 'Basse', color: 'default' },
};

export const ROLE = {
  admin: 'Administrateur',
  member: 'Membre',
};

export const SORTS = [
  { value: 'dueDate', label: 'Échéance la plus proche' },
  { value: '-dueDate', label: 'Échéance la plus lointaine' },
  { value: 'priority', label: 'Priorité' },
  { value: '-updatedAt', label: 'Dernière modification' },
  { value: 'title', label: 'Titre (A → Z)' },
];

export const toOptions = (map) => Object.entries(map).map(([value, v]) => ({ value, label: v.label ?? v }));
