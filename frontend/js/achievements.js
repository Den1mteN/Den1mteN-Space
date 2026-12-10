// --- перемикання вкладок усередині кожного .achv-блоку ---
document.querySelectorAll('.achv').forEach(function (block) {
  const buttons = block.querySelectorAll('.achv-button');
  const panels = block.querySelectorAll('.achv-panel');

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      const name = button.dataset.tab;

      buttons.forEach(function (b) { b.classList.remove('active'); });
      panels.forEach(function (p) { p.classList.remove('active'); });

      button.classList.add('active');
      block.querySelector('.achv-panel[data-panel="' + name + '"]').classList.add('active');
    });
  });
});

// --- визначення адміна з JWT ---
function achvParseJwt(token) {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch (e) {
    return null;
  }
}

function achvIsAdmin() {
  const token = localStorage.getItem('token');
  if (!token) return false;
  const payload = achvParseJwt(token);
  return payload && payload.role === 'admin';
}

// --- одна функція для будь-якої простої nickname-таблиці ---
function achvInitTable(block) {
  const apiPath = block.dataset.api;
  const fields = block.dataset.fields.split(',').map(function (f) { return f.trim(); }).filter(Boolean);
  const showDiff = block.dataset.showDiff === 'true';
  const pointsLabel = block.dataset.pointsLabel || '';
  const showRating = block.dataset.ratingPercent === 'true';

  const tbody = block.querySelector('.achv-body');
  const addRow = block.querySelector('.achv-add-row');
  const nicknameInput = block.querySelector('.achv-new-nickname');
  const addBtn = block.querySelector('.achv-add-btn');

  const totalCols = 2 + fields.length + (showDiff ? 1 : 0) + (pointsLabel ? 1 : 0) + (showRating ? 1 : 0) + 1;

  function computeDiff(row) {
    return (row.goals_scored || 0) - (row.goals_conceded || 0);
  }

  function computePoints(row) {
    return (row.wins || 0) * 3 + (row.draws || 0);
  }

  // рейтинг у відсотках: набрані очки від максимально можливих (3 очки за матч)
  function computeRating(row) {
    const games = row.games || 0;
    if (games === 0) return '—';
    return Number((computePoints(row) / (games * 3) * 100).toFixed(1)) + '%';
  }

  function renderRow(row, rank, isAdmin) {
    const tr = document.createElement('tr');
    tr.dataset.id = row.id;

    let html = '<td>' + rank + '</td>';

    html += isAdmin
      ? '<td><input type="text" data-field="nickname" value="' + row.nickname + '"></td>'
      : '<td>' + row.nickname + '</td>';

    fields.forEach(function (f) {
      const val = row[f] || 0;
      html += isAdmin
        ? '<td><input type="number" data-field="' + f + '" value="' + val + '"></td>'
        : '<td>' + val + '</td>';
    });

    if (showDiff) html += '<td>' + computeDiff(row) + '</td>';
    if (pointsLabel) html += '<td>' + computePoints(row) + '</td>';
    if (showRating) html += '<td>' + computeRating(row) + '</td>';

    html += isAdmin
      ? '<td><button class="achv-action-btn" data-action="save">💾</button><button class="achv-action-btn" data-action="delete">🗑️</button></td>'
      : '<td></td>';

    tr.innerHTML = html;
    return tr;
  }

  function load() {
    const isAdmin = block.dataset.readonly !== 'true' && achvIsAdmin();

    fetch(apiPath)
      .then(function (res) { return res.json(); })
      .then(function (data) {
        tbody.innerHTML = '';
        const rows = data.rows || data.players || [];

        if (!data.success || rows.length === 0) {
          tbody.innerHTML = '<tr><td colspan="' + totalCols + '" style="opacity:0.6">Поки немає даних</td></tr>';
        } else {
          rows.forEach(function (row, i) {
            tbody.appendChild(renderRow(row, i + 1, isAdmin));
          });
        }

        if (addRow) addRow.style.display = isAdmin ? 'flex' : 'none';
      })
      .catch(function (err) {
        console.error(apiPath + ' load error:', err);
        tbody.innerHTML = '<tr><td colspan="' + totalCols + '" style="opacity:0.6">Помилка завантаження</td></tr>';
      });
  }

  tbody.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const tr = btn.closest('tr');
    const id = tr.dataset.id;

    if (btn.dataset.action === 'save') {
      const body = {};
      tr.querySelectorAll('input').forEach(function (input) {
        const field = input.dataset.field;
        body[field] = field === 'nickname' ? input.value : parseInt(input.value, 10);
      });

      fetch(apiPath + '/' + id, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + localStorage.getItem('token')
        },
        body: JSON.stringify(body)
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data.success) load();
          else alert('Помилка: ' + data.message);
        });

    } else if (btn.dataset.action === 'delete') {
      if (!confirm('Видалити цей рядок?')) return;

      fetch(apiPath + '/' + id, {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data.success) load();
          else alert('Помилка: ' + data.message);
        });
    }
  });

  if (addBtn) {
    addBtn.addEventListener('click', function () {
      const nickname = nicknameInput.value.trim();
      if (!nickname) return;

      fetch(apiPath, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + localStorage.getItem('token')
        },
        body: JSON.stringify({ nickname: nickname })
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data.success) {
            nicknameInput.value = '';
            load();
          } else {
            alert('Помилка: ' + data.message);
          }
        });
    });
  }

  block._achvLoad = load;

  load();
}

document.querySelectorAll('.achv-table-block').forEach(achvInitTable);
