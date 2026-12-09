// Базовый адрес TheMealDB. Ключ не нужен, тестовый ключ "1" встроен в путь.
const BASE = 'https://www.themealdb.com/api/json/v1/1';

// Приводим «сырой» ответ API к удобной структуре.
function normalizeMeal(meal) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if (name && name.trim()) {
      const part = measure && measure.trim()
        ? `${measure.trim()} ${name.trim()}`
        : name.trim();
      ingredients.push(part);
    }
  }
  return {
    id: String(meal.idMeal),
    name: meal.strMeal || 'Без названия',
    category: meal.strCategory || '',
    area: meal.strArea || '',
    image: meal.strMealThumb || '',
    steps: meal.strInstructions || '',
    ingredients,
  };
}

// Категории для выпадающего списка.
export async function fetchCategories() {
  const res = await fetch(`${BASE}/categories.php`);
  if (!res.ok) throw new Error(`Не удалось загрузить категории (${res.status})`);
  const data = await res.json();
  return (data.categories || []).map((c) => c.strCategory);
}

// Рецепты по категории.
export async function fetchByCategory(category) {
  const res = await fetch(`${BASE}/filter.php?c=${encodeURIComponent(category)}`);
  if (!res.ok) throw new Error(`Не удалось загрузить рецепты (${res.status})`);
  const data = await res.json();
  return (data.meals || []).map(normalizeMeal);
}

// Поиск по названию.
export async function searchMeals(query) {
  const res = await fetch(`${BASE}/search.php?s=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error(`Ошибка поиска (${res.status})`);
  const data = await res.json();
  return (data.meals || []).map(normalizeMeal);
}

// Полный рецепт по id (filter.php отдаёт мало полей — нужен отдельный запрос).
export async function fetchMealById(id) {
  const res = await fetch(`${BASE}/lookup.php?i=${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(`Не удалось загрузить рецепт (${res.status})`);
  const data = await res.json();
  if (!data.meals || !data.meals.length) return null;
  return normalizeMeal(data.meals[0]);
}