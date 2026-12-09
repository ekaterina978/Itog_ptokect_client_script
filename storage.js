const FAV_KEY = 'recipe-book:favorites';

export function loadFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids) {
  localStorage.setItem(FAV_KEY, JSON.stringify(ids));
}

export function toggleFavorite(id) {
  const list = loadFavorites();
  const index = list.indexOf(id);
  if (index === -1) list.push(id);
  else list.splice(index, 1);
  saveFavorites(list);
  return list;
}