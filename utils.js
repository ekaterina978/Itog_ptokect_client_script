// Экранирование пользовательского ввода и данных API (защита от XSS).
export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Валидация поискового запроса.
export function validateSearch(raw) {
  const value = raw.trim();
  if (value === '') return { ok: true, value: '' };
  if (value.length < 2) {
    return { ok: false, error: 'Введите минимум 2 символа для поиска.' };
  }
  if (value.length > 20) {
    return { ok: false, error: 'Слишком длинный запрос (максимум 20 символов).' };
  }
  return { ok: true, value };
}

// Сокращение лишних запросов: запрос уходит только после паузы ввода.
export function debounce(fn, delay = 400) {
  let timerId;
  return function (...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn.apply(this, args), delay);
  };
}

// Перевод категорий на русский (данные API англоязычные).
const CATEGORY_RU = {
  Beef: 'Говядина',
  Breakfast: 'Завтрак',
  Chicken: 'Курица',
  Dessert: 'Десерт',
  Goat: 'Козлятина',
  Lamb: 'Баранина',
  Miscellaneous: 'Разное',
  Pasta: 'Паста',
  Pork: 'Свинина',
  Seafood: 'Морепродукты',
  Side: 'Гарнир',
  Starter: 'Закуска',
  Vegan: 'Веганское',
  Vegetarian: 'Вегетарианское',
};

export function translateCategory(cat) {
  return CATEGORY_RU[cat] || cat;
}