// The views of Arif. `shipped: false` hides a view from the hero sentence and the switcher bar.
// `hero` is the phrase used in the home page's "Also available as" sentence.

export interface View { id: string; path: string; label: string; hero: string; shipped: boolean }

export const VIEWS: View[] = [
  { id: 'status', path: '/status', label: 'Status', hero: 'a status page', shipped: true },
  { id: 'api', path: '/api', label: 'API', hero: 'an API', shipped: true },
  { id: 'bot', path: '/bot', label: 'Chat bot', hero: 'a chat bot', shipped: true },
  { id: 'line', path: '/line', label: 'Subway map', hero: 'a subway map', shipped: true },
  { id: 'card', path: '/card', label: 'Trading card', hero: 'a trading card', shipped: true },
  { id: '1999', path: '/1999', label: '1999', hero: 'a 1999 homepage', shipped: true },
  { id: 'receipt', path: '/receipt', label: 'Receipt', hero: 'a receipt', shipped: true },
];

export const shippedViews = () => VIEWS.filter((v) => v.shipped);
export const isShipped = (id: string) => VIEWS.some((v) => v.id === id && v.shipped);

export function nextView(id: string): View {
  const list = shippedViews();
  if (!list.length) return { id: 'plain', path: '/', label: 'Plain', hero: 'a plain page', shipped: true };
  const i = list.findIndex((v) => v.id === id);
  return list[(i + 1) % list.length];
}
