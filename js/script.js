// 1. Находим элементы страницы.
const search = document.querySelector('#search');
const category = document.querySelector('#category');
const container = document.querySelector('#cards');
const statusText = document.querySelector('#status');
const empty = document.querySelector('#empty');
const savedCount = document.querySelector('#saved-count');
const onlyFavorites = document.querySelector('#only-favorites');
const reset = document.querySelector('#reset');
const form = document.querySelector('#brief-form');
const task = document.querySelector('#task');
const format = document.querySelector('#format');
const selectionInfo = document.querySelector('#selection-info');
const submitTask = document.querySelector('#submit-task');
const retry = document.querySelector('#retry');
let selectedIds = [];

// 2. Совмещаем поиск, цвет, подборку и избранное.
function filterCards() {
  const query = search.value.trim().toLowerCase();
  let visible = 0;
  for (const card of container.querySelectorAll('article')) {
    const title = card.querySelector('h3').textContent.toLowerCase();
    const matchesSearch = title.includes(query);
    const matchesCategory = category.value === 'all' || card.dataset.category === category.value;
    const matchesTask = selectedIds.length === 0 || selectedIds.includes(card.dataset.id);
    const saved = card.querySelector('.favorite').getAttribute('aria-pressed') === 'true';
    card.hidden = !(matchesSearch && matchesCategory && matchesTask && (!onlyFavorites.checked || saved));
    if (!card.hidden) visible = visible + 1;
  }
  statusText.textContent = 'Найдено карточек: ' + visible;
  empty.hidden = visible !== 0;
}

// 3. Меняем сердечко и пересчитываем избранное.
function toggleFavorite(event) {
  const button = event.currentTarget;
  const selected = button.getAttribute('aria-pressed') === 'true';
  button.setAttribute('aria-pressed', String(!selected));
  button.querySelector('.heart').textContent = selected ? '♡' : '♥';
  button.querySelector('.favorite-label').textContent = selected ? 'В избранное' : 'В избранном';
  const count = container.querySelectorAll('.favorite[aria-pressed="true"]').length;
  savedCount.textContent = 'В избранном: ' + count;
  filterCards();
}

// 4. Подбираем карточки из каталога, без обращения к ИИ.
function selectByTask(event) {
  event.preventDefault();
  const text = task.value.trim().toLowerCase();
  if (text.length < 10) {
    task.setCustomValidity('Введите не менее 10 символов без пробелов по краям.');
    task.reportValidity();
    return;
  }
  const suitable = [];
  const matching = [];
  for (const card of container.querySelectorAll('article')) {
    if (card.dataset.formats.split(' ').includes(format.value)) {
      suitable.push(card.dataset.id);
      const words = card.dataset.keywords.split(' ');
      if (words.some(word => text.includes(word))) matching.push(card.dataset.id);
    }
  }
  selectedIds = matching.length > 0 ? matching : suitable;
  // Слова с основами «тёпл» и «холод» задают цветовой фильтр.
  const warm = /т[её]пл|беж|золот/.test(text);
  const cold = /холод|син|голуб/.test(text);
  category.value = warm && !cold ? 'warm' : cold && !warm ? 'cold' : 'all';
  search.value = '';
  onlyFavorites.checked = false;
  selectionInfo.textContent = 'Задача: «' + task.value.trim() + '». Формат: ' + format.selectedOptions[0].textContent + '. Подбор по формату' + (matching.length > 0 ? ' и ключевым словам.' : '.');
  selectionInfo.hidden = false;
  filterCards();
  statusText.scrollIntoView({ block: 'center' });
}

function resetSelection() {
  selectedIds = [];
  search.value = '';
  category.value = 'all';
  onlyFavorites.checked = false;
  selectionInfo.hidden = true;
  form.reset();
  task.setCustomValidity('');
  filterCards();
}

search.addEventListener('input', filterCards);
category.addEventListener('change', filterCards);
onlyFavorites.addEventListener('change', filterCards);
form.addEventListener('submit', selectByTask);
task.addEventListener('input', () => task.setCustomValidity(''));
reset.addEventListener('click', resetSelection);

// 5. Создаём карточки из локального JSON.
function renderCards(items) {
  container.innerHTML = '';
  savedCount.textContent = 'В избранном: 0';
  for (const item of items) {
    const card = document.createElement('article');
    card.dataset.id = String(item.id);
    card.dataset.category = item.category;
    card.dataset.formats = item.formats;
    card.dataset.keywords = item.keywords;
    card.innerHTML = `
      <img src="${item.image}" alt="${item.title}">
      <h3>${item.title}</h3>
      <p>${item.description}</p>
      <details><summary>Почему подходит</summary><p>${item.explanation}</p></details>
      <button class="favorite" type="button" aria-pressed="false"><span class="heart" aria-hidden="true">♡</span><span class="favorite-label">В избранное</span></button>
    `;
    card.querySelector('.favorite').addEventListener('click', toggleFavorite);
    container.append(card);
  }
}

// 6. Загружаем JSON. При ошибке доступны сообщение и повтор.
async function loadCards() {
  statusText.textContent = 'Загрузка карточек...';
  retry.hidden = true;
  for (const control of [search, category, onlyFavorites, reset, submitTask]) control.disabled = true;
  try {
    const response = await fetch('data/data.json');
    if (!response.ok) throw new Error('Ошибка загрузки данных');
    const items = await response.json();
    renderCards(items);
    for (const control of [search, category, onlyFavorites, reset, submitTask]) control.disabled = false;
    filterCards();
  } catch {
    statusText.textContent = 'Не удалось загрузить карточки. Проверьте соединение и запуск через Live Server.';
    retry.hidden = false;
  }
}
retry.addEventListener('click', loadCards);
loadCards();
