/** Ouvre un lien externe : WhatsApp dans un nouvel onglet, mailto dans la fenêtre courante. */
export function openExternal(url: string) {
  if (url.startsWith('mailto:')) window.location.href = url
  else window.open(url, '_blank', 'noopener,noreferrer')
}
