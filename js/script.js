// Elementos da interface e estado atual da aplicação.
const form = document.querySelector('#cep-form');
const cepInput = document.querySelector('#cep');
const searchButton = document.querySelector('#search-button');
const formMessage = document.querySelector('#form-message');
const actionMessage = document.querySelector('#action-message');
const saveButton = document.querySelector('#save-button');
const historyKey = 'buscacep-history';
const favoritesKey = 'buscacep-favorites';
let history = readStorage(historyKey);
let favorites = readStorage(favoritesKey);
let currentAddress = null;
let searching = false;

// Máscara de CEP e armazenamento local (sem banco de dados).
function digits(value) { return String(value || '').replace(/\D/g, '').slice(0, 8); }
function formatCep(value) { return digits(value).replace(/^(\d{5})(\d)/, '$1-$2'); }
function readStorage(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(data) ? data.filter(item => item && /^\d{8}$/.test(digits(item.cep))) : [];
  } catch { return []; }
}
function writeStorage(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); return true; }
  catch { return false; }
}
function message(element, text, error = false) {
  element.textContent = text;
  element.classList.toggle('error', error);
}
cepInput.addEventListener('input', () => {
  cepInput.value = formatCep(cepInput.value);
  cepInput.removeAttribute('aria-invalid');
  message(formMessage, '');
});
form.addEventListener('submit', event => {
  event.preventDefault();
  searchCep(cepInput.value);
});
document.querySelectorAll('.example').forEach(button => {
  button.addEventListener('click', () => searchCep(button.dataset.cep));
});

// Validação e consumo assíncrono da API externa ViaCEP.
async function searchCep(value) {
  if (searching) return;
  const cep = digits(value);
  cepInput.value = formatCep(cep);
  if (cep.length !== 8) {
    cepInput.setAttribute('aria-invalid', 'true');
    message(formMessage, 'Informe um CEP com exatamente 8 números.', true);
    cepInput.focus();
    return;
  }
  cepInput.removeAttribute('aria-invalid');
  searching = true;
  searchButton.disabled = true;
  searchButton.textContent = 'Consultando...';
  message(formMessage, 'Buscando informações no ViaCEP...');
  clearResult();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: controller.signal });
    if (!response.ok) throw new Error('Falha no serviço');
    const data = await response.json();
    if (data.erro === true || data.erro === 'true') {
      message(formMessage, 'CEP não encontrado. Confira os números e tente novamente.', true);
      return;
    }
    const address = {
      cep: formatCep(cep), logradouro: data.logradouro || '', bairro: data.bairro || '',
      localidade: data.localidade || '', uf: data.uf || '', complemento: data.complemento || '', ddd: data.ddd || ''
    };
    showAddress(address);
    history = [address, ...history.filter(item => item.cep !== address.cep)].slice(0, 8);
    const persisted = writeStorage(historyKey, history);
    renderLists();
    message(formMessage, persisted ? 'Consulta realizada com sucesso.' : 'Consulta realizada. O navegador não permitiu salvar o histórico.');
  } catch (error) {
    message(formMessage, error.name === 'AbortError' ? 'A consulta demorou demais. Tente novamente.' : 'Não foi possível consultar o CEP. Verifique sua conexão e tente novamente.', true);
  } finally {
    clearTimeout(timeout);
    searching = false;
    searchButton.disabled = false;
    searchButton.textContent = 'Consultar CEP →';
  }
}

// Renderização segura: os valores externos são inseridos como texto, não HTML.
function clearResult() {
  currentAddress = null;
  document.querySelector('#result').hidden = true;
  document.querySelector('#result-badge').hidden = true;
  document.querySelector('#empty-result').hidden = false;
  message(actionMessage, '');
}
function showAddress(address) {
  currentAddress = address;
  const fields = { street: 'logradouro', district: 'bairro', 'result-cep': 'cep', city: 'localidade', state: 'uf', complement: 'complemento', ddd: 'ddd' };
  Object.entries(fields).forEach(([id, field]) => {
    document.getElementById(id).textContent = address[field] || 'Não informado';
  });
  document.querySelector('#empty-result').hidden = true;
  document.querySelector('#result').hidden = false;
  document.querySelector('#result-badge').hidden = false;
  message(actionMessage, '');
  updateSaveButton();
}
function updateSaveButton() {
  const saved = currentAddress && favorites.some(item => item.cep === currentAddress.cep);
  saveButton.textContent = saved ? '★ Remover favorito' : '☆ Salvar favorito';
  saveButton.setAttribute('aria-pressed', String(Boolean(saved)));
}
saveButton.addEventListener('click', () => {
  if (!currentAddress) return;
  const saved = favorites.some(item => item.cep === currentAddress.cep);
  favorites = saved ? favorites.filter(item => item.cep !== currentAddress.cep) : [currentAddress, ...favorites];
  const persisted = writeStorage(favoritesKey, favorites);
  renderLists();
  message(actionMessage, persisted ? (saved ? 'Favorito removido.' : 'Endereço salvo nos favoritos.') : 'Alteração feita apenas nesta sessão: armazenamento indisponível.', !persisted);
});
document.querySelector('#copy-button').addEventListener('click', async () => {
  if (!currentAddress) return;
  const a = currentAddress;
  const text = [a.logradouro, a.bairro, [a.localidade, a.uf].filter(Boolean).join(' - '), `CEP ${a.cep}`].filter(Boolean).join(', ');
  try {
    await navigator.clipboard.writeText(text);
    message(actionMessage, 'Endereço copiado!');
  } catch {
    message(actionMessage, 'Não foi possível copiar automaticamente. Selecione o endereço e copie manualmente.', true);
  }
});
document.querySelector('#clear-history').addEventListener('click', () => {
  history = [];
  const persisted = writeStorage(historyKey, history);
  renderLists();
  message(formMessage, persisted ? 'Histórico limpo.' : 'Histórico limpo nesta sessão.', !persisted);
});

// Cria os itens de histórico e favoritos com eventos individuais.
function renderList(id, items, removable) {
  const list = document.getElementById(`${id}-list`);
  list.replaceChildren();
  document.getElementById(`${id}-empty`).hidden = items.length > 0;
  items.forEach(address => {
    const li = document.createElement('li');
    const entry = document.createElement('button');
    entry.type = 'button';
    entry.className = 'address-entry';
    const title = document.createElement('strong');
    title.textContent = address.logradouro || address.localidade || address.cep;
    const detail = document.createElement('span');
    detail.textContent = [address.cep, [address.localidade, address.uf].filter(Boolean).join(' - ')].filter(Boolean).join(' · ');
    entry.append(title, detail);
    entry.addEventListener('click', () => {
      if (searching) return;
      cepInput.value = address.cep;
      cepInput.removeAttribute('aria-invalid');
      showAddress(address);
      message(formMessage, 'Endereço recuperado dos dados salvos no navegador.');
    });
    li.append(entry);
    if (removable) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Remover favorito ${address.cep}`);
      remove.addEventListener('click', () => {
        favorites = favorites.filter(item => item.cep !== address.cep);
        const persisted = writeStorage(favoritesKey, favorites);
        renderLists();
        message(formMessage, persisted ? 'Favorito removido.' : 'Favorito removido nesta sessão.', !persisted);
      });
      li.append(remove);
    }
    list.append(li);
  });
}
function renderLists() {
  renderList('history', history, false);
  renderList('favorites', favorites, true);
  document.querySelector('#favorites-count').textContent = favorites.length;
  document.querySelector('#clear-history').disabled = history.length === 0;
  updateSaveButton();
}
renderLists();
