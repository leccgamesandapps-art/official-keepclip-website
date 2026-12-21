(function (global) {
  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $$(sel, root) {
    return Array.from((root || document).querySelectorAll(sel));
  }

  function requireSession() {
    const s = KeepclipVault.getSession();
    if (!s || !s.accountId) {
      location.href = 'start.html';
      return null;
    }
    return s;
  }

  function logout() {
    KeepclipVault.clearSession();
    location.href = 'start.html';
  }

  function showMsg(el, text, type) {
    if (!el) return;
    el.className = 'msg ' + (type || 'info');
    el.textContent = text;
    el.hidden = false;
  }

  function hideMsg(el) {
    if (el) el.hidden = true;
  }

  function uid() {
    return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function originBase() {
    return location.origin.replace(/\/$/, '');
  }

  function shareUrl(code) {
    return originBase() + '/share/' + encodeURIComponent(code);
  }

  async function api(path, opts) {
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json', ...(opts && opts.headers) },
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || res.statusText || 'Request failed');
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function platformFromUrl(url) {
    try {
      const u = new URL(url);
      const h = u.hostname.replace(/^www\./, '');
      if (h.includes('tiktok')) return 'tiktok';
      if (h.includes('instagram') || h === 'instagr.am') return 'instagram';
      if (h.includes('threads')) return 'threads';
      if (h.includes('youtube') || h === 'youtu.be') return 'youtube';
      return 'link';
    } catch {
      return 'link';
    }
  }

  global.KC = {
    $,
    $$,
    requireSession,
    logout,
    showMsg,
    hideMsg,
    uid,
    originBase,
    shareUrl,
    api,
    platformFromUrl,
  };
})(typeof window !== 'undefined' ? window : globalThis);
