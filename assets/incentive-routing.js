// Stable incentive IDs and internal navigation. No database schema changes.
export function withIncentiveIds(cards) {
  const used = new Set();
  return cards.map((card) => {
    const base = String(card.id || card.title || 'incentive')
      .toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100) || 'incentive';
    let id = base, n = 2;
    while (used.has(id)) id = base + '-' + n++;
    used.add(id);
    return { ...card, id };
  });
}

export function incentiveDetailUrl(id) {
  const url = new URL('/incentives/detail.html', location.origin);
  url.searchParams.set('id', id);
  url.searchParams.set('return', location.pathname + location.search + location.hash);
  return url.href;
}
