/**
 * Affiche une erreur d'API : les erreurs par champ vont sous les champs du formulaire,
 * le reste dans un message global. Renvoie le message affiché.
 */
export function showApiError(err, { form, message, fieldMap = {} } = {}) {
  const fields = err?.fields ?? {};
  const known = form ? Object.keys(form.getFieldsValue(true)) : [];
  const placed = [];
  for (const [apiField, msg] of Object.entries(fields)) {
    const name = fieldMap[apiField] ?? apiField;
    if (form && known.includes(name)) {
      form.setFields([{ name, errors: [msg] }]);
      placed.push(name);
    }
  }
  const text = err?.message ?? 'Une erreur est survenue.';
  if (!placed.length || err?.status !== 422) message?.error(text);
  return text;
}

/** Règles de validation côté client, alignées sur celles du serveur. */
export const rules = {
  required: (msg) => ({ required: true, whitespace: true, message: msg }),
  email: { type: 'email', message: "Format d'adresse e-mail invalide (ex. nom@domaine.fr)." },
  password: { min: 8, message: 'Le mot de passe doit contenir au moins 8 caractères.' },
  max: (n, label) => ({ max: n, message: `${label} ne peut pas dépasser ${n} caractères.` }),
};
