(function () {
  const CLOUD = window.KC_CLOUD || 1;
  const isYT = CLOUD === 2;
  const pageTitle = isYT ? 'Cloud 2 \u00b7 YouTube' : 'Cloud 1 \u00b7 TikTok / IG / Threads';

  const session = KC.requireSession();
  if (!session) return;

  const hash = () => (location.hash || '#link').replace(/^#/, '') || 'link';

  function setActiveTab() {
    const h = hash().split('/')[0];
    KC.$$('.tabs a').forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + h);
    });
  }

  function render() {
    setActiveTab();
    const h = hash();
    const parts = h.split('/');
    const view = parts[0];
    const id = parts[1];

    KC.$$('[data-view]').forEach((el) => {
      el.hidden = el.getAttribute('data-view') !== view;
    });

    if (view === 'saved') renderSaved();
    if (view === 'saved_view' && id) renderSavedView(id);
    if (view === 'view' && window._lastFetch) renderView(window._lastFetch);
  }

  function renderSaved() {
    const list = KC.$('#saved-list');
    const items = KeepclipVault.getItems(CLOUD);
    if (!items.length) {
      list.innerHTML = '<div class="empty">No saved clips yet. Paste a link to start.</div>';
      return;
    }
    list.innerHTML = items
      .map((it) => {
        const thumb = it.thumbnail
          ? `<img src="${escapeAttr(it.thumbnail)}" alt="" loading="lazy" />`
          : `<div class="thumb"></div>`;
        const code = isYT ? it.yourYTCode : it.yourCode;
        return `<div class="item" data-id="${escapeAttr(it.id)}">
          ${thumb}
          <div class="meta">
            <h3>${escapeHtml(it.title || it.url)}</h3>
            <div class="src">${escapeHtml(it.platform || '')}${code ? ' \u00b7 ' + escapeHtml(code) : ''}</div>
          </div>
          <div class="actions">
            <a class="btn ghost" href="#saved_view/${escapeAttr(it.id)}">Open</a>
          </div>
        </div>`;
      })
      .join('');
  }

  function renderSavedView(id) {
    const it = KeepclipVault.getItem(CLOUD, id);
    const box = KC.$('#saved-view-box');
    if (!it) {
      box.innerHTML = '<div class="empty">Item not found.</div>';
      return;
    }
    const code = isYT ? it.yourYTCode : it.yourCode;
    const share = code ? KC.shareUrl(code) : '';
    box.innerHTML = `
      ${it.thumbnail ? `<img src="${escapeAttr(it.thumbnail)}" alt="" style="width:100%;max-height:280px;object-fit:cover;border-radius:10px;margin-bottom:1rem;" />` : ''}
      <h2 style="margin-top:0;">${escapeHtml(it.title || 'Untitled')}</h2>
      <p class="src">${escapeHtml(it.platform || '')} \u00b7 <a href="${escapeAttr(it.url)}" target="_blank" rel="noopener">Original</a></p>
      ${code ? `<p><label>Share code</label><input readonly value="${escapeAttr(code)}" /></p>
      <p><label>Share link</label><input readonly value="${escapeAttr(share)}" id="share-link-input" />
      <button type="button" class="btn secondary" style="margin-top:0.5rem;" id="copy-share">Copy link</button></p>` : '<p class="msg info">No public code yet.</p>'}
      <div class="row" style="margin-top:1rem;">
        <button type="button" class="btn secondary" id="make-share" ${code ? 'hidden' : ''}>Create share link</button>
        <button type="button" class="btn ghost" id="remove-item">Remove</button>
        <a class="btn ghost" href="#saved">\u2190 Saved</a>
      </div>`;
    const copyBtn = KC.$('#copy-share');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const inp = KC.$('#share-link-input');
        if (inp) {
          navigator.clipboard.writeText(inp.value).then(() => {
            copyBtn.textContent = 'Copied';
            setTimeout(() => (copyBtn.textContent = 'Copy link'), 1500);
          });
        }
      });
    }
    const makeBtn = KC.$('#make-share');
    if (makeBtn) {
      makeBtn.addEventListener('click', () => createShare(it));
    }
    KC.$('#remove-item').addEventListener('click', () => {
      KeepclipVault.removeItem(CLOUD, it.id);
      location.hash = '#saved';
    });
  }

  function renderView(meta) {
    const box = KC.$('#view-box');
    if (!meta) {
      box.innerHTML = '<div class="empty">Nothing to show.</div>';
      return;
    }
    box.innerHTML = `
      ${meta.thumbnail ? `<img src="${escapeAttr(meta.thumbnail)}" alt="" style="width:100%;max-height:280px;object-fit:cover;border-radius:10px;margin-bottom:1rem;" />` : ''}
      <h2 style="margin-top:0;">${escapeHtml(meta.title || 'Untitled')}</h2>
      <p>${escapeHtml(meta.author || '')} \u00b7 ${escapeHtml(meta.platform || '')}</p>
      <p><a href="${escapeAttr(meta.url)}" target="_blank" rel="noopener">Open original</a></p>
      <button type="button" class="btn" id="save-item">Save to cloud</button>
      <a class="btn ghost" href="#link">\u2190 Back</a>`;
    KC.$('#save-item').addEventListener('click', () => saveFromMeta(meta));
  }

  async function fetchLink() {
    const input = KC.$('#url-input');
    const msg = KC.$('#link-msg');
    const url = (input.value || '').trim();
    if (!url) {
      KC.showMsg(msg, 'Paste a public link', 'err');
      return;
    }
    KC.hideMsg(msg);
    const btn = KC.$('#fetch-btn');
    btn.disabled = true;
    try {
      const data = await KC.api('/api/fetch', {
        method: 'POST',
        body: JSON.stringify({ url }),
      });
      window._lastFetch = {
        url: data.url || url,
        title: data.title || '',
        author: data.author || data.author_name || '',
        thumbnail: data.thumbnail || data.thumbnail_url || '',
        platform: data.platform || KC.platformFromUrl(url),
      };
      location.hash = '#view';
    } catch (err) {
      KC.showMsg(msg, err.message || 'Could not fetch link', 'err');
    } finally {
      btn.disabled = false;
    }
  }

  async function saveFromMeta(meta) {
    const item = {
      id: KC.uid(),
      url: meta.url,
      title: meta.title,
      author: meta.author,
      thumbnail: meta.thumbnail,
      platform: meta.platform,
      savedAt: Date.now(),
      yourCode: null,
      yourYTCode: null,
    };
    KeepclipVault.addItem(CLOUD, item);
    try {
      await createShare(item, true);
    } catch (_) {}
    location.hash = '#saved_view/' + item.id;
  }

  async function createShare(item, silent) {
    try {
      const data = await KC.api('/api/share', {
        method: 'POST',
        body: JSON.stringify({
          action: 'create',
          accountId: session.accountId,
          cloud: CLOUD,
          item: {
            id: item.id,
            url: item.url,
            title: item.title,
            author: item.author,
            thumbnail: item.thumbnail,
            platform: item.platform,
          },
        }),
      });
      const items = KeepclipVault.getItems(CLOUD);
      const idx = items.findIndex((x) => x.id === item.id);
      if (idx >= 0) {
        if (isYT) items[idx].yourYTCode = data.code;
        else items[idx].yourCode = data.code;
        KeepclipVault.setItems(CLOUD, items);
      }
      if (!silent) location.hash = '#saved_view/' + item.id;
      return data;
    } catch (err) {
      if (!silent) alert(err.message || 'Share failed');
      throw err;
    }
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&')
      .replace(/</g, '<')
      .replace(/>/g, '>')
      .replace(/"/g, '"');
  }
  function escapeAttr(s) {
    return escapeHtml(s).replace(/'/g, '&#39;');
  }

  const titleEl = KC.$('#page-title');
  if (titleEl) titleEl.textContent = pageTitle;
  KC.$('#logout')?.addEventListener('click', () => KC.logout());
  KC.$('#fetch-btn')?.addEventListener('click', fetchLink);
  KC.$('#url-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') fetchLink();
  });

  window.addEventListener('hashchange', render);
  render();
})();
