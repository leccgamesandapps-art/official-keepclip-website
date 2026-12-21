/* Keepclip local vault — keepclip.v1 with legacy migration */
(function (global) {
  const KEY = 'keepclip.v1';
  const LEGACY = ['keepclip.cloud.v3', 'keepclip.cloud.v2', 'keepclip.v2'];

  function readRaw() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    for (const k of LEGACY) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) {
          const data = JSON.parse(raw);
          localStorage.setItem(KEY, JSON.stringify(data));
          return data;
        }
      } catch (_) {}
    }
    return null;
  }

  function write(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function getSession() {
    const d = readRaw();
    if (!d || !d.session) return null;
    return d.session;
  }

  function setSession(session) {
    const d = readRaw() || { items: [], ytItems: [], session: null };
    d.session = session;
    write(d);
  }

  function clearSession() {
    const d = readRaw() || { items: [], ytItems: [] };
    d.session = null;
    write(d);
  }

  function getItems(cloud) {
    const d = readRaw() || { items: [], ytItems: [] };
    return cloud === 2 ? (d.ytItems || []) : (d.items || []);
  }

  function setItems(cloud, items) {
    const d = readRaw() || { items: [], ytItems: [], session: null };
    if (cloud === 2) d.ytItems = items;
    else d.items = items;
    write(d);
  }

  function addItem(cloud, item) {
    const items = getItems(cloud);
    items.unshift(item);
    setItems(cloud, items);
    return item;
  }

  function removeItem(cloud, id) {
    const items = getItems(cloud).filter((x) => x.id !== id);
    setItems(cloud, items);
  }

  function getItem(cloud, id) {
    return getItems(cloud).find((x) => x.id === id) || null;
  }

  global.KeepclipVault = {
    getSession,
    setSession,
    clearSession,
    getItems,
    setItems,
    addItem,
    removeItem,
    getItem,
    readRaw,
  };
})(typeof window !== 'undefined' ? window : globalThis);
