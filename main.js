import { fetchCategories, fetchByCategory, searchMeals, fetchMealById } from './api.js';
import { loadFavorites, toggleFavorite } from './storage.js';
import {
  showStatus, renderRecipes, renderFavorites, openRecipeModal, closeRecipeModal,
} from './ui.js';
import { validateSearch, debounce, escapeHtml, translateCategory } from './utils.js';

// Кэш загруженных деталей рецептов: повторное открытие не дёргает API.
const recipeCache = new Map();

// Все когда-либо загруженные рецепты (id -> объект).
// Нужно, чтобы избранное отображалось независимо от текущей категории/поиска.
const knownMeals = new Map();

let meals = [];
let favorites = loadFavorites();
let currentCategory = '';
let currentSort = 'name';

const searchInput = document.getElementById('search-input');
const categoryFilter = document.getElementById('category-filter');
const sortSelect = document.getElementById('sort-select');
const modalClose = document.getElementById('modal-close');
const modal = document.getElementById('recipe-modal');

// ===== Вспомогательные =====
function rememberMeals(list) {
  list.forEach((m) => knownMeals.set(m.id, m));
}

function getKnownMeals() {
  return [...knownMeals.values()];
}

// ===== Старт =====
async function init() {
  showStatus('Загрузка категорий...', 'loading');
  try {
    const categories = await fetchCategories();
    categoryFilter.insertAdjacentHTML(
      'beforeend',
      categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(translateCategory(c))}</option>`).join('')
    );
  } catch (err) {
    console.warn('Категории недоступны:', err.message);
  }

  showStatus('Загрузка рецептов...', 'loading');
  try {
    meals = await searchMeals('');
    if (!meals.length) meals = await fetchByCategory('Beef');
    rememberMeals(meals);
    sortAndRender();

    // Догружаем избранные рецепты, которых нет в knownMeals
    // (например, после перезагрузки страницы из другой категории).
    await ensureFavoritesLoaded();

    renderFavorites(getKnownMeals(), favorites);
    showStatus('');
  } catch (err) {
    showStatus(`Не удалось загрузить данные: ${err.message}`, 'error');
  }
}

// Подгружаем по id те избранные рецепты, которых ещё нет в knownMeals.
async function ensureFavoritesLoaded() {
  const missing = favorites.filter((id) => !knownMeals.has(id));
  if (!missing.length) return;

  // Параллельно, но без падения всего, если один запрос упал.
  const results = await Promise.allSettled(missing.map((id) => fetchMealById(id)));
  results.forEach((r) => {
    if (r.status === 'fulfilled' && r.value) {
      knownMeals.set(r.value.id, r.value);
    }
  });
}

// ===== Сортировка (англоязычная локаль) и отрисовка =====
function sortAndRender() {
  const sorted = [...meals].sort((a, b) => {
    if (currentSort === 'name') return a.name.localeCompare(b.name, 'en');
    return b.name.localeCompare(a.name, 'en');
  });
  renderRecipes(sorted, favorites);
}

// ===== Поиск (debounce + валидация) =====
const handleSearch = debounce(async (raw) => {
  const v = validateSearch(raw);
  if (!v.ok) {
    showStatus(v.error, 'error');
    return;
  }
  if (v.value === '') {
    if (currentCategory) return applyCategory(currentCategory);
    return init();
  }

  showStatus('Поиск...', 'loading');
  try {
    meals = await searchMeals(v.value);
    rememberMeals(meals);
    sortAndRender();
    renderFavorites(getKnownMeals(), favorites);
    showStatus(meals.length ? '' : 'Ничего не найдено.', meals.length ? 'info' : 'empty');
  } catch (err) {
    showStatus(`Ошибка поиска: ${err.message}`, 'error');
  }
}, 400);

searchInput.addEventListener('input', (e) => handleSearch(e.target.value));

// ===== Категория =====
async function applyCategory(category) {
  if (!category) return init();
  showStatus('Загрузка категории...', 'loading');
  try {
    meals = await fetchByCategory(category);
    rememberMeals(meals);
    sortAndRender();
    renderFavorites(getKnownMeals(), favorites);
    showStatus('');
  } catch (err) {
    showStatus(`Ошибка загрузки категории: ${err.message}`, 'error');
  }
}

categoryFilter.addEventListener('change', (e) => {
  currentCategory = e.target.value;
  applyCategory(currentCategory);
});

// ===== Сортировка =====
sortSelect.addEventListener('change', (e) => {
  currentSort = e.target.value;
  sortAndRender();
});

// ===== Делегирование кликов по карточкам =====
function handleCardClick(e) {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = btn.dataset.id;

  if (btn.dataset.action === 'fav') {
    favorites = toggleFavorite(id);
    // Если рецепт из текущего списка — он уже в knownMeals (rememberMeals выше),
    // но на всякий случай добавим из meals.
    rememberMeals(meals);
    sortAndRender();
    renderFavorites(getKnownMeals(), favorites);
    return;
  }
  if (btn.dataset.action === 'open') {
    openById(id);
  }
}

document.getElementById('recipes-grid').addEventListener('click', handleCardClick);
document.getElementById('favorites-grid').addEventListener('click', handleCardClick);

// ===== Открытие рецепта (с кэшем) =====
async function openById(id) {
  const fromKnown = knownMeals.get(id);
  if (fromKnown && fromKnown.ingredients && fromKnown.ingredients.length) {
    return openRecipeModal(fromKnown);
  }
  if (recipeCache.has(id)) return openRecipeModal(recipeCache.get(id));

  showStatus('Загрузка рецепта...', 'loading');
  try {
    const meal = await fetchMealById(id);
    if (!meal) {
      showStatus('Рецепт не найден.', 'empty');
      return;
    }
    recipeCache.set(id, meal);
    knownMeals.set(id, meal);
    openRecipeModal(meal);
    showStatus('');
  } catch (err) {
    showStatus(`Ошибка загрузки рецепта: ${err.message}`, 'error');
  }
}

// ===== Модалка =====
modalClose.addEventListener('click', closeRecipeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeRecipeModal();
});

// ===== Старт =====
init();