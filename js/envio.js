/**
 * Gives each submission an ID, so retrying the same answers never duplicates the request.
 * Editing the form after an attempt starts a new submission: the server would ignore changes under the old ID.
 */
export function criarEnvio(form) {
  let id = crypto.randomUUID();
  let tentado = false;
  form.addEventListener('input', () => {
    if (!tentado) return;
    id = crypto.randomUUID();
    tentado = false;
  });
  return () => {
    tentado = true;
    return id;
  };
}
