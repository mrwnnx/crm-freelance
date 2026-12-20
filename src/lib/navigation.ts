/** Quitte l'app vers une autre adresse (retour vers Claude après l'accord). Isolé pour les tests. */
export function leaveTo(url: string): void {
  window.location.assign(url)
}
