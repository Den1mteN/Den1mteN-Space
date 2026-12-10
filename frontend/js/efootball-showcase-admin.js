(function () {
  'use strict';

  const showcaseItems = [
    { key: 'best-squad', label: 'Найсильніший склад' },
    { key: 'best-division', label: 'Позиція в дивізіоні' }
  ];

  function isAdmin() {
    const token = localStorage.getItem('token');
    if (!token) return false;

    try {
      const parts = token.split('.');
      if (parts.length < 2) return false;

      let payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      payload = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=');

      return JSON.parse(atob(payload)).role === 'admin';
    } catch (err) {
      return false;
    }
  }

  function imageEndpoint(key) {
    return '/api/efootball/showcase-image/' + encodeURIComponent(key);
  }

  function setMessage(message, isError) {
    return {
      message: message,
      color: isError ? '#ff8b8b' : '#75f0bc'
    };
  }

  function initShowcase(item, adminMode) {
    const panel = document.querySelector(
      '.achv-panel[data-panel="' + item.key + '"]'
    );
    if (!panel) return;

    // У вихідному шаблоні може бути лише текст-заглушка.
    panel.querySelectorAll('p').forEach(function (paragraph) {
      paragraph.remove();
    });

    let frame = panel.querySelector('.efootball-showcase-frame');
    let image = panel.querySelector('img');

    if (!frame) {
      frame = document.createElement('div');
      frame.className = 'efootball-showcase-frame';

      if (image && image.parentNode) {
        image.parentNode.insertBefore(frame, image);
        frame.appendChild(image);
      } else {
        panel.insertBefore(frame, panel.firstChild);
      }
    } else if (image && !frame.contains(image)) {
      image.remove();
      frame.appendChild(image);
    }

    if (!image) {
      image = document.createElement('img');
      frame.appendChild(image);
    }

    image.className = 'efootball-showcase-image';
    image.alt = item.label;
    image.removeAttribute('style');
    image.style.display = 'none';

    let emptyMessage = frame.querySelector('.efootball-showcase-empty');
    if (!emptyMessage) {
      emptyMessage = document.createElement('div');
      emptyMessage.className = 'efootball-showcase-empty';
      emptyMessage.textContent = 'Фото ще не завантажено';
      frame.appendChild(emptyMessage);
    }
    emptyMessage.style.display = 'flex';

    image.onload = function () {
      image.style.display = 'block';
      emptyMessage.style.display = 'none';
    };

    image.onerror = function () {
      image.style.display = 'none';
      emptyMessage.style.display = 'flex';
    };

    image.src = imageEndpoint(item.key) + '?v=' + Date.now();

    if (!adminMode || panel.querySelector('.efootball-showcase-admin')) {
      return;
    }

    const controls = document.createElement('div');
    controls.className = 'efootball-showcase-admin';

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/png';
    fileInput.hidden = true;
    fileInput.setAttribute('aria-label', 'Вибрати нове PNG-зображення');

    const replaceButton = document.createElement('button');
    replaceButton.type = 'button';
    replaceButton.className = 'efootball-showcase-btn';
    replaceButton.textContent = '🖼️ Замінити фото';

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'efootball-showcase-btn efootball-showcase-delete';
    deleteButton.textContent = '🗑️ Видалити фото';

    const status = document.createElement('div');
    status.className = 'efootball-showcase-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');

    controls.appendChild(fileInput);
    controls.appendChild(replaceButton);
    controls.appendChild(deleteButton);
    controls.appendChild(status);
    panel.appendChild(controls);

    function showStatus(message, isError) {
      const result = setMessage(message, isError);
      status.textContent = result.message;
      status.style.color = result.color;
    }

    function setBusy(isBusy) {
      replaceButton.disabled = isBusy;
      deleteButton.disabled = isBusy;
      replaceButton.textContent = isBusy ? 'Зачекай…' : '🖼️ Замінити фото';
    }

    replaceButton.addEventListener('click', function () {
      fileInput.click();
    });

    fileInput.addEventListener('change', async function () {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;

      if (file.type !== 'image/png') {
        showStatus('Обери зображення у форматі PNG.', true);
        fileInput.value = '';
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) {
        showStatus('Потрібно увійти в акаунт адміністратора.', true);
        fileInput.value = '';
        return;
      }

      const formData = new FormData();
      formData.append('image', file);

      setBusy(true);
      showStatus('Завантаження…', false);

      try {
        const response = await fetch(imageEndpoint(item.key), {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + token },
          body: formData
        });

        const data = await response.json().catch(function () {
          return {};
        });

        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Не вдалося оновити фото.');
        }

        image.style.display = 'none';
        emptyMessage.style.display = 'flex';
        image.src = imageEndpoint(item.key) + '?v=' + Date.now();

        showStatus('Фото успішно оновлено ✅', false);
      } catch (err) {
        showStatus(err.message || 'Помилка завантаження.', true);
      } finally {
        setBusy(false);
        fileInput.value = '';
      }
    });

    deleteButton.addEventListener('click', async function () {
      if (!window.confirm('Видалити фото «' + item.label + '»?')) return;

      const token = localStorage.getItem('token');
      if (!token) {
        showStatus('Потрібно увійти в акаунт адміністратора.', true);
        return;
      }

      setBusy(true);
      showStatus('Видалення…', false);

      try {
        const response = await fetch(imageEndpoint(item.key), {
          method: 'DELETE',
          headers: { 'Authorization': 'Bearer ' + token }
        });

        const data = await response.json().catch(function () {
          return {};
        });

        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Не вдалося видалити фото.');
        }

        image.style.display = 'none';
        emptyMessage.style.display = 'flex';
        showStatus('Фото видалено ✅', false);
      } catch (err) {
        showStatus(err.message || 'Помилка видалення.', true);
      } finally {
        setBusy(false);
      }
    });
  }

  function init() {
    const adminMode = isAdmin();
    showcaseItems.forEach(function (item) {
      initShowcase(item, adminMode);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
