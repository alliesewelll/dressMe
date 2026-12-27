function normalizeWardrobeColor(value) {
 return String(value || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
// Every search word may match any descriptive field; no item data is changed.
function filterWardrobe(items, query, category = '', missingOnly = false, unwornOnly = false, uncategorizedOnly = false, missingColorOnly = false) {
 const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase().trim();
 const colorQuery = /^color:\s*(.+)$/i.exec(String(query || '').trim());
 const shade = colorQuery && normalizeWardrobeColor(colorQuery[1]);
 const terms = normalize(shade ? '' : query).split(/\s+/).filter(Boolean);
 const fields = ['item_name', 'category', 'subcategory', 'brand', 'primary_color', 'pattern', 'material'];
 return items.filter(item => {
  if (shade && normalizeWardrobeColor(item.primary_color) !== shade) return false;
  if (missingColorOnly && normalize(item.primary_color)) return false;
  if (uncategorizedOnly && normalize(item.category)) return false;
  if (unwornOnly && (item.times_worn ?? 0) !== 0) return false;
  if (missingOnly && !['primary_color', 'category', 'material', 'pattern', 'subcategory']
   .some(field => !String(item[field] ?? '').trim())) return false;
  if (category && normalize(item.category) !== normalize(category)) return false;
  const values = fields.map(field => normalize(item[field]));
  return terms.every(term => values.some(value => value.includes(term)));
 });
}
function sortWardrobe(items, order = 'default') {
 const sorted = [...items];
 const name = (a, b) => String(a.item_name ?? '').localeCompare(String(b.item_name ?? ''), 'en', {sensitivity: 'base'}) || a.item_id - b.item_id;
 if (order === 'newest') {
  const added = item => {
   const timestamp = Date.parse(item.created_at || '');
   return Number.isFinite(timestamp) ? timestamp : -Infinity;
  };
  sorted.sort((a, b) => {
   const first = added(a), second = added(b);
   return first === second ? b.item_id - a.item_id : first > second ? -1 : 1;
  });
 }
 if (order === 'name') sorted.sort(name);
 if (order === 'least-worn') sorted.sort((a, b) => (a.times_worn ?? 0) - (b.times_worn ?? 0) || name(a, b));
 if (order === 'most-worn') sorted.sort((a, b) => (b.times_worn ?? 0) - (a.times_worn ?? 0) || name(a, b));
 return sorted;
}
function wardrobeSearchSummary(shown, total, {query = '', category = '', missingOnly = false, unwornOnly = false, uncategorizedOnly = false, missingColorOnly = false, order = 'default'} = {}) {
 const filters = [];
 if (query.trim()) filters.push(`Search: “${query.trim()}”`);
 if (category) filters.push(`Category: ${category}`);
 if (missingOnly) filters.push('Missing details only');
 if (unwornOnly) filters.push('Unworn only');
 if (uncategorizedOnly) filters.push('No category only');
 if (missingColorOnly) filters.push('Missing color only');
 const sortLabels = {newest: 'newest added', name: 'name A–Z', 'least-worn': 'least worn first', 'most-worn': 'most worn first'};
 if (Object.hasOwn(sortLabels, order)) filters.push(`Sorted by ${sortLabels[order]}`);
 return `${shown} of ${total} pieces shown` + (filters.length ? ' · ' + filters.join(' · ') : '');
}
if (typeof module !== 'undefined') module.exports = {filterWardrobe, sortWardrobe, wardrobeSearchSummary};
