/** The named text fields of a form, trimmed. Empty ones are left out, because the API rejects "" for email and phone. */
export function formValues(form: FormData, ...names: string[]): Record<string, string> {
  const entries = names.map((name) => [name, String(form.get(name) ?? "").trim()]);
  return Object.fromEntries(entries.filter(([, value]) => value));
}
