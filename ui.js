import { escapeHtml, translateCategory } from './utils.js';

// DOM-узлы кэшируем один раз.
const statusEl = document.getElementById('status');
const gridEl = document.getElementById('recipes-grid');
const favGridEl = document.getElementById('favorites-grid');
const modalEl = document.getElementById('recipe-modal');
const modalBodyEl = document.getElementById('modal-body');

export function showStatus(text, type = 'info') {
  statusEl.textContent = text;
  statusEl.className = `status status--${type}`;
}

function cardTemplate(meal, isFavorite) {
  return `
    <article class="card" data-id="${escapeHtml(meal.id)}">
      <img src="${escapeHtml(meal.image)}" alt="${escapeHtml(meal.name)}" loading="lazy" />
      <h3>${escapeHtml(meal.name)}</h3>
      <p class="meta">${escapeHtml(translateCategory(meal.category))}${meal.area ? ' • ' + escapeHtml(meal.area) : ''}</p>
      <div class="card__actions">
        <button type="button" data-action="open" data-id="${escapeHtml(meal.id)}">Открыть</button>
        <button type="button" data-action="fav" data-id="${escapeHtml(meal.id)}">
          ${isFavorite ? '★ В избранном' : '☆ В избранное'}
        </button>
      </div>
    </article>
  `;
}

export function renderRecipes(meals, favorites) {
  if (!meals.length) {
    gridEl.innerHTML = '';
    showStatus('Ничего не найдено. Измените запрос или категорию.', 'empty');
    return;
  }
  gridEl.innerHTML = meals
    .map((m) => cardTemplate(m, favorites.includes(m.id)))
    .join('');
}

// ВАЖНО: сюда передаём полный список известных рецептов,
// а не только текущую категорию — иначе избранное «пропадает».
export function renderFavorites(allKnownMeals, favorites) {
  if (!favorites.length) {
    favGridEl.innerHTML = '<p class="muted">Пока пусто. Нажмите ☆ на карточке рецепта.</p>';
    return;
  }

  // Сохраняем порядок избранного (как добавляли), а не порядок allKnownMeals.
  const byId = new Map(allKnownMeals.map((m) => [m.id, m]));
  const favMeals = favorites.map((id) => byId.get(id)).filter(Boolean);

  if (!favMeals.length) {
    favGridEl.innerHTML = '<p class="muted">Избранные рецепты загружаются...</p>';
    return;
  }

  favGridEl.innerHTML = favMeals.map((m) => cardTemplate(m, true)).join('');
}

export function openRecipeModal(meal) {
  const ingredientsHtml = meal.ingredients && meal.ingredients.length
    ? meal.ingredients.map((i) => `<li>${escapeHtml(i)}</li>`).join('')
    : '<li>Ингредиенты не указаны</li>';

  modalBodyEl.innerHTML = `
    <h2 id="modal-title">${escapeHtml(meal.name)}</h2>
    ${meal.image ? `<img class="modal__img" src="${escapeHtml(meal.image)}" alt="${escapeHtml(meal.name)}" />` : ''}
    <p class="meta">${escapeHtml(translateCategory(meal.category))}${meal.area ? ' • ' + escapeHtml(meal.area) : ''}</p>
    <h3>Ингредиенты</h3>
    <ul>${ingredientsHtml}</ul>
    <h3>Приготовление</h3>
    <p class="steps">${escapeHtml(meal.steps || 'Описание отсутствует')}</p>
  `;
  modalEl.classList.remove('hidden');
}

export function closeRecipeModal() {
  modalEl.classList.add('hidden');
}