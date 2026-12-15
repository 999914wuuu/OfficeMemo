/* OfficeMemo — Sticker Library（pCloud 貼紙庫）v1.3
   圖片經 OfficeMemo 的 Worker 從 pCloud 讀取；縮圖和原圖會存在這台裝置的瀏覽器裡 */
(() => {
  const OM = window.OM, { h, toast } = OM;
  const LIST_KEY = 'om-stk-list', RECENT_KEY = 'om-stk-recent', CACHE_NAME = 'om-stk-v1', ANIM_KEY = 'om-stk-anim';

  const css = `
#stkLib{min-height:200px}
.sbar{display:flex;gap:6px;align-items:center;margin:2px 0 10px}
.sbar .field{flex:1}
.shead{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:15px;font-weight:600}
.shead .n{color:var(--muted);font-weight:400;font-size:12px}
.sgroups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px}
.sgroup{border:1px solid var(--line);background:var(--field);border-radius:14px;padding:8px 10px 8px 8px;cursor:pointer;display:flex;flex-direction:row;align-items:center;gap:10px;color:inherit;min-width:0;text-align:left}
.sgroup:hover{border-color:var(--accent)}
.sgroup .cv{width:52px;height:52px;flex:0 0 52px;display:flex;align-items:center;justify-content:center;font-size:24px;color:var(--muted)}
.sgroup .tx{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.sgroup .cv img{max-width:100%;max-height:100%;object-fit:contain}
.sgroup b{font-weight:500;font-size:13px;line-height:1.35;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.scrumb{display:flex;flex-wrap:wrap;align-items:center;gap:2px;margin:0 0 10px;font-size:14px}
.scrumb button{border:none;background:transparent;color:var(--accent);cursor:pointer;padding:4px 2px;font:inherit}
.scrumb .cur{font-weight:600;padding:4px 2px}
.scrumb .sep{color:var(--muted)}
.scrumb .n{color:var(--muted);font-size:12px;margin-left:6px}
.sitem.anim::after{content:"▶";position:absolute;right:5px;bottom:4px;font-size:9px;color:var(--muted)}
.sprev{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px}
.sprevbox{background:var(--page);border-radius:18px;padding:16px;width:min(360px,100%);display:flex;flex-direction:column;gap:12px;align-items:center}
.sprevimg{width:100%;aspect-ratio:1;display:flex;align-items:center;justify-content:center;background:var(--field);border-radius:14px;padding:14px}
.sprevimg img{max-width:100%;max-height:100%;object-fit:contain}
.sprevnm{font-size:13px;color:var(--muted);text-align:center;overflow-wrap:anywhere}
.sprevbtns{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.sprevbtns .btn{min-height:40px}
.sgroup small{color:var(--muted);font-size:11px}
.sgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:6px}
.sitem{aspect-ratio:1;border:1px solid transparent;border-radius:12px;background:var(--field);display:flex;align-items:center;justify-content:center;padding:6px;cursor:pointer;position:relative;
  -webkit-touch-callout:none;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.sitem:hover{border-color:var(--line)}
.sitem img{max-width:100%;max-height:100%;object-fit:contain;pointer-events:none;-webkit-user-drag:none}
.sitem.busy{opacity:.5}
.smenu{position:fixed;z-index:50;background:var(--page);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 34px rgba(0,0,0,.22);padding:6px;display:flex;flex-direction:column;min-width:150px}
.smenu button{border:none;background:transparent;text-align:left;padding:10px 12px;border-radius:8px;font-size:14px;cursor:pointer;color:inherit}
.smenu button:hover{background:var(--soft)}
.smenu .nm{font-size:11px;color:var(--muted);padding:4px 12px 6px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sempty{color:var(--muted);font-size:13px;padding:14px 0}
`;
  if (!document.getElementById('stkCss')) { const st = document.createElement('style'); st.id = 'stkCss'; st.textContent = css; document.head.append(st); }

  /* ---------- 資料 ---------- */
  let data = (() => { try { return JSON.parse(localStorage.getItem(LIST_KEY)); } catch (e) { return null; } })();
  let recent = (() => { try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch (e) { return []; } })();
  let loading = false, err = '', view = { g: null }, q = '', fetchedOnce = false;
  const SORTS = [['name', '名稱'], ['new', '最新'], ['used', '最近用']];
  let sortBy = (() => { try { return localStorage.getItem('om-stk-sort') || 'name'; } catch (e) { return 'name'; } })();
  const tOf = it => { const t = Date.parse(it.m || ''); return isNaN(t) ? 0 : t; };
  const usedRank = it => { const i = recent.indexOf(it.id); return i < 0 ? 1e9 : i; };
  const byName = (a, b) => a.localeCompare(b, 'ja', { numeric: true });
  function sortItems(list) {
    const a = [...list];
    if (sortBy === 'new') a.sort((x, y) => tOf(y) - tOf(x) || byName(x.n, y.n));
    else if (sortBy === 'used') a.sort((x, y) => usedRank(x) - usedRank(y) || byName(x.n, y.n));
    else a.sort((x, y) => byName(x.n, y.n));
    return a;
  }
  function sortFolders(list) {
    const a = [...list];
    if (sortBy === 'new') a.sort((x, y) => Math.max(...y.items.map(tOf)) - Math.max(...x.items.map(tOf)) || byName(x.name, y.name));
    else if (sortBy === 'used') a.sort((x, y) => Math.min(...x.items.map(usedRank)) - Math.min(...y.items.map(usedRank)) || byName(x.name, y.name));
    else a.sort((x, y) => byName(x.name, y.name));
    return a;
  }
  const root = () => document.getElementById('stkLib');
  const byId = id => data && data.items.find(x => x.id === id);
  const dirOf = it => (it.p || '').split('/').slice(0, -1).join('/');   // 貼紙所在資料夾，例如「A/B」
  const nameOf = path => path.split('/').pop();

  async function loadList(fresh) {
    if (loading) return; loading = true; err = '';
    if (!data) render();
    try {
      if (!OM.syOn()) throw new Error('nosync');
      const r = await OM.sy('/stk/list' + (fresh ? '?fresh=1' : ''));
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) throw new Error('pass');
      if (!r.ok || j.error) throw new Error(j.error || ('HTTP ' + r.status));
      data = j; fetchedOnce = true;
      try { localStorage.setItem(LIST_KEY, JSON.stringify(j)); } catch (e) {}
    } catch (e) {
      err = e.message === 'nosync' ? '要先在「匯出 → 雲端同步」連上 Worker，才能讀貼紙庫。'
        : e.message === 'pass' ? '通關密碼不對。'
        : e.message === 'pcloud-not-configured' ? 'Worker 還沒設定 pCloud（PCLOUD_AUTH）。'
        : e.message === 'pcloud-auth' ? 'pCloud 權杖失效了，要重新取得一次（照設定說明的步驟）。'
        : e.message === 'pcloud-folder' ? '在 pCloud 找不到貼紙資料夾，確認 STICKER_PATH 的設定。'
        : '讀不到貼紙庫：' + e.message;
    }
    loading = false; render();
  }

  /* ---------- 圖片快取（這台裝置的瀏覽器） ---------- */
  const mem = new Map();
  let cacheP = null;
  const cache = () => cacheP || (cacheP = ('caches' in window ? caches.open(CACHE_NAME).catch(() => null) : Promise.resolve(null)));
  async function getBlob(kind, it) {
    const key = `https://om.local/${kind}/${it.id}/${it.h}`;
    if (mem.has(key)) return mem.get(key);
    const p = (async () => {
      const c = await cache();
      if (c) { const hit = await c.match(key).catch(() => null); if (hit) return hit.blob(); }
      const r = await OM.sy(`/stk/${kind}?id=${it.id}&h=${it.h}`);
      if (!r.ok) throw new Error('img ' + r.status);
      const b = await r.blob();
      if (c) c.put(key, new Response(b, { headers: { 'Content-Type': b.type || 'image/png' } })).catch(() => {});
      return b;
    })();
    mem.set(key, p); p.catch(() => mem.delete(key));
    return p;
  }
  // 同時最多抓 4 張縮圖
  const queue = []; let running = 0;
  function enqueue(fn) { return new Promise((res, rej) => { queue.push({ fn, res, rej }); pump(); }); }
  function pump() { while (running < 4 && queue.length) { const { fn, res, rej } = queue.shift(); running++; fn().then(res, rej).finally(() => { running--; pump(); }); } }
  const urls = new Map();
  async function thumbURL(it) {
    if (urls.has(it.id + it.h)) return urls.get(it.id + it.h);
    const b = await enqueue(() => getBlob('thumb', it));
    const u = URL.createObjectURL(b); urls.set(it.id + it.h, u); return u;
  }
  let io = null;
  const imgItem = new WeakMap();
  function lazyImg(it) {
    const img = h('img', { alt: it.n });
    imgItem.set(img, it);
    if (urls.has(it.id + it.h)) img.src = urls.get(it.id + it.h);
    else { if (!io) io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const x = imgItem.get(e.target); if (x) thumbURL(x).then(u => { e.target.src = u; }).catch(() => { e.target.alt = '×'; }); }), { rootMargin: '200px' }); io.observe(img); }
    return img;
  }

  async function asPng(blob) {
    if (blob.type === 'image/png') return blob;
    const bmp = await createImageBitmap(blob);
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    c.getContext('2d').drawImage(bmp, 0, 0);
    return new Promise(res => c.toBlob(res, 'image/png'));
  }
  const pngOf = it => getBlob('file', it).then(asPng);

  let animMap = (() => { try { return JSON.parse(localStorage.getItem(ANIM_KEY)) || {}; } catch (e) { return {}; } })();
  async function isAnimated(it) {
    const k = it.id + ':' + it.h;
    if (k in animMap) return animMap[k];
    const b = await getBlob('file', it), u8 = new Uint8Array(await b.slice(0, 400000).arrayBuffer());
    let anim = false;
    for (let i = 8; i + 8 < u8.length;) {   // 走過 PNG 的區塊：IDAT 之前出現 acTL 就是動態 PNG
      const len = (u8[i] << 24 | u8[i + 1] << 16 | u8[i + 2] << 8 | u8[i + 3]) >>> 0;
      const type = String.fromCharCode(u8[i + 4], u8[i + 5], u8[i + 6], u8[i + 7]);
      if (type === 'acTL') { anim = true; break; }
      if (type === 'IDAT' || type === 'IEND') break;
      i += 12 + len;
    }
    if (b.type === 'image/gif') anim = true;
    animMap[k] = anim;
    try { localStorage.setItem(ANIM_KEY, JSON.stringify(animMap)); } catch (e) {}
    return anim;
  }
  let gifLib = null;
  const loadGifLib = () => gifLib || (gifLib = new Promise((res, rej) => {
    const sc = document.createElement('script'); sc.src = 'apng2gif.js?v=1.0';
    sc.onload = () => res(window.apngToGif); sc.onerror = () => { gifLib = null; rej(new Error('load')); }; document.head.append(sc);
  }));
  async function saveGif(it) {
    try {
      const src = await getBlob('file', it);
      const gif = src.type === 'image/gif' ? src : (await loadGifLib())(await src.arrayBuffer());
      await shareOrDownload(gif, `${it.n}.gif`);
      addRecent(it);
    } catch (e) { toast('轉成 GIF 失敗'); }
  }
  async function shareOrDownload(blob, name) {
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove();
  }

  function addRecent(it) { recent = [it.id, ...recent.filter(x => x !== it.id)].slice(0, 100); try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch (e) {} }

  /* ---------- 動作 ---------- */
  async function copy(it, el) {
    el && el.classList.add('busy');
    try {
      if (!window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write) throw new Error('nosupport');
      // Safari 要在點擊的當下建立 ClipboardItem，內容可以之後才準備好
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngOf(it) })]);
      addRecent(it); toast('已複製，到要用的地方貼上');
    } catch (e) {
      toast(e.message === 'nosupport' ? '這個瀏覽器不能複製圖片，長按改用其他方式' : '複製失敗，再點一次試試');
    }
    el && el.classList.remove('busy');
  }
  async function saveImg(it) {
    try {
      const b = await getBlob('file', it);
      const keep = b.type === 'image/png' || b.type === 'image/gif';   // 原檔是 PNG／GIF 就原封不動存（動態的也保留）
      const out = keep ? b : await asPng(b);
      await shareOrDownload(out, `${it.n}.${out.type === 'image/gif' ? 'gif' : 'png'}`);
      addRecent(it);
    } catch (e) { toast('存不下來，再試一次'); }
  }
  async function paste(it) {
    try { const b = await getBlob('file', it); addRecent(it); OM.addImg(b); } catch (e) { toast('讀不到圖片，再試一次'); }
  }

  async function setCover(it) {
    try {
      const r = await OM.sy('/stk/cover', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ g: dirOf(it), p: it.p }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.error) throw new Error(j.error || r.status);
      (data.covers = data.covers || {})[dirOf(it)] = it;
      try { localStorage.setItem(LIST_KEY, JSON.stringify(data)); } catch (e) {}
      toast(`已設成「${nameOf(dirOf(it))}」的封面`);
    } catch (e) { toast('封面沒設成功，再試一次'); }
  }

  let prevEl = null, prevUrl = null;
  function closePreview() { if (prevEl) { prevEl.remove(); prevEl = null; } if (prevUrl) { URL.revokeObjectURL(prevUrl); prevUrl = null; } }
  function openPreview(it) {
    closePreview(); closeMenu();
    const save = navigator.canShare ? '存到照片' : '下載';
    const img = h('img', { alt: it.n });
    if (urls.has(it.id + it.h)) img.src = urls.get(it.id + it.h);
    const btns = h('div', { class: 'sprevbtns' },
      h('button', { class: 'btn', text: '複製', onclick: () => copy(it) }),
      h('button', { class: 'btn', text: save, onclick: () => saveImg(it) }),
      h('button', { class: 'btn', text: '貼到這頁', onclick: () => { closePreview(); paste(it); } }),
      dirOf(it) ? h('button', { class: 'btn', text: '設成封面', onclick: () => setCover(it) }) : null);
    const box = h('div', { class: 'sprevbox' }, h('div', { class: 'sprevimg' }, img), h('div', { class: 'sprevnm', text: it.n }), btns);
    prevEl = h('div', { class: 'sprev' }, box);
    prevEl.addEventListener('click', e => { if (e.target === prevEl) closePreview(); });
    const dlg = document.getElementById('dlgSticker');
    (dlg && dlg.open ? dlg : document.body).append(prevEl);
    getBlob('file', it).then(b => { if (!prevEl || !box.isConnected) return; prevUrl = URL.createObjectURL(b); img.src = prevUrl; }).catch(() => {});
    isAnimated(it).then(anim => {
      if (!anim || !box.isConnected) return;
      btns.insertBefore(h('button', { class: 'btn', text: '存成 GIF', onclick: () => saveGif(it) }), btns.children[2]);
      document.querySelectorAll(`.sitem[data-k="${it.id}:${it.h}"]`).forEach(x => x.classList.add('anim'));
    }).catch(() => {});
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && prevEl) { e.stopPropagation(); e.preventDefault(); closePreview(); } }, true);

  let menuEl = null;
  function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
  function openMenu(it, x, y) {
    closeMenu();
    pngOf(it).catch(() => {}); // 先準備好，按「存到照片」時才不會等太久
    const save = navigator.canShare ? '存到照片' : '下載';
    menuEl = h('div', { class: 'smenu' },
      h('div', { class: 'nm', text: it.n }),
      h('button', { text: '複製', onclick: () => { closeMenu(); copy(it); } }),
      h('button', { text: save, onclick: () => { closeMenu(); saveImg(it); } }),
      h('button', { text: '貼到這頁', onclick: () => { closeMenu(); paste(it); } }),
      dirOf(it) ? h('button', { text: '設成封面', onclick: () => { closeMenu(); setCover(it); } }) : null,
      h('button', { text: '取消', onclick: closeMenu }));
    const dlg = document.getElementById('dlgSticker');
    (dlg && dlg.open ? dlg : document.body).append(menuEl);
    const r = menuEl.getBoundingClientRect();
    menuEl.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
    menuEl.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
  }
  document.addEventListener('pointerdown', e => { if (menuEl && !menuEl.contains(e.target)) closeMenu(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuEl) { e.stopPropagation(); closeMenu(); } }, true);

  function itemEl(it) {
    const k = it.id + ':' + it.h;
    const b = h('div', { class: 'sitem' + (animMap[k] ? ' anim' : ''), 'data-k': k, role: 'button', tabindex: '0', title: `${it.n}　點一下複製並放大，長按有更多選項` }, lazyImg(it));
    let t = null, sx = 0, sy = 0, long = false;
    b.addEventListener('pointerdown', e => { if (e.button > 0) return; long = false; sx = e.clientX; sy = e.clientY; clearTimeout(t); t = setTimeout(() => { long = true; openMenu(it, sx, sy); }, 480); });
    b.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10) clearTimeout(t); });
    b.addEventListener('pointerup', () => { clearTimeout(t); });
    b.addEventListener('pointercancel', () => clearTimeout(t));
    b.addEventListener('click', () => { if (long) { long = false; return; } copy(it, b); openPreview(it); });
    b.addEventListener('contextmenu', e => { e.preventDefault(); clearTimeout(t); long = true; openMenu(it, e.clientX, e.clientY); });
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copy(it, b); } });
    return b;
  }

  /* ---------- 畫面 ---------- */
  // 某個資料夾底下：子資料夾、直接放在這層的貼紙
  function folderInfo(path) {
    const subs = new Map(), direct = [];
    const pre = path ? path + '/' : '';
    data.items.forEach(it => {
      const d = dirOf(it);
      if (d === path) { direct.push(it); return; }
      if (path && !d.startsWith(pre)) return;
      if (!path && !d) return;
      const name = d.slice(pre.length).split('/')[0];
      if (!subs.has(name)) subs.set(name, []);
      subs.get(name).push(it);
    });
    return { direct, subs: [...subs.entries()].map(([name, items]) => {
      const full = pre + name;
      const hasSub = items.some(it => dirOf(it) !== full);
      const own = items.filter(it => dirOf(it) === full);
      return { name, full, items, hasSub, cover: hasSub ? null : ((data.covers && data.covers[full]) || own[0]) };
    }) };
  }
  const STACK = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="7" y="3.5" width="11" height="14" rx="2" transform="rotate(8 12.5 10.5)"/><rect x="5.5" y="5" width="11" height="14" rx="2" transform="rotate(-6 11 12)"/><rect x="6.5" y="6.5" width="11" height="14" rx="2" fill="var(--field)"/></svg>';
  // （封面沒選時由 Worker 固定挑一張；長按貼紙 →「設成封面」可以換）
  function grid(items) {
    if (!items.length) return h('div', { class: 'sempty', text: '沒有符合的貼紙。' });
    const g = h('div', { class: 'sgrid' }); items.forEach(it => g.append(itemEl(it))); return g;
  }
  function groupCard(name, count, cover, icon, onclick, stack) {
    const cv = h('span', { class: 'cv' });
    if (stack) cv.innerHTML = STACK;
    else if (cover) cv.append(lazyImg(cover)); else cv.textContent = icon || '✦';
    return h('button', { class: 'sgroup', title: name, onclick }, cv, h('span', { class: 'tx' }, h('b', { text: name }), h('small', { text: `${count} 張` })));
  }

  function render() {
    const el = root(); if (!el) return;
    closeMenu();
    const keepFocus = document.activeElement && document.activeElement.id === 'stkQ';
    el.innerHTML = '';
    const inp = h('input', { class: 'field', id: 'stkQ', type: 'search', placeholder: '搜尋名稱、群組、標籤', value: q, autocomplete: 'off', enterkeyhint: 'search' });
    inp.addEventListener('input', () => { q = inp.value; render(); });
    const cur = SORTS.find(x => x[0] === sortBy) || SORTS[0];
    const sortBtn = h('button', { class: 'btn sm', text: '⇅ ' + cur[1], title: '排序：名稱 → 最新 → 最近用', onclick: () => {
      const i = SORTS.findIndex(x => x[0] === sortBy); sortBy = SORTS[(i + 1) % SORTS.length][0];
      try { localStorage.setItem('om-stk-sort', sortBy); } catch (e) {} render(); } });
    el.append(h('div', { class: 'sbar' }, inp, sortBtn, h('button', { class: 'btn sm', text: loading ? '…' : '↻', title: '重新讀取 pCloud', onclick: () => loadList(true) })));
    if (keepFocus) { inp.focus(); try { inp.setSelectionRange(q.length, q.length); } catch (e) {} }

    if (!data) { el.append(h('p', { class: 'hint', text: err || '讀取貼紙庫中…' })); return; }
    if (err) el.append(h('p', { class: 'hint', text: err }));
    if (!data.items.length) { el.append(h('p', { class: 'hint', text: `pCloud 的「${data.root || '/Stickers'}」資料夾裡還沒有圖片。用 pCloud App 把圖片存進去，每個子資料夾就是一個群組。` })); return; }

    const k = q.trim().toLowerCase();
    if (k) {
      const hits = data.items.filter(it => [it.n, it.g, ...(it.t || [])].some(v => (v || '').toLowerCase().includes(k)));
      el.append(h('div', { class: 'shead' }, '搜尋結果', h('span', { class: 'n', text: `${hits.length} 張` })), grid(sortItems(hits)));
      return;
    }
    const go = path => { view.g = path; render(); el.scrollIntoView({ block: 'nearest' }); };
    if (view.g === '__recent') {
      const items = recent.map(byId).filter(Boolean);
      el.append(h('div', { class: 'scrumb' }, h('button', { text: '群組', onclick: () => go(null) }), h('span', { class: 'sep', text: '/' }), h('span', { class: 'cur', text: 'Recent' })), grid(items));
      return;
    }
    if (view.g === '__root') {
      const items = sortItems(folderInfo('').direct);
      el.append(h('div', { class: 'scrumb' }, h('button', { text: '群組', onclick: () => go(null) }), h('span', { class: 'sep', text: '/' }), h('span', { class: 'cur', text: '未分組' })), grid(items));
      return;
    }
    if (view.g && !data.items.some(it => (dirOf(it) + '/').startsWith(view.g + '/'))) view.g = null;   // 資料夾不見了就回最外層
    const path = view.g || '';
    const info = folderInfo(path);
    if (path) {
      const parts = path.split('/'), crumb = h('div', { class: 'scrumb' }, h('button', { text: '群組', onclick: () => go(null) }));
      parts.forEach((p, i) => {
        crumb.append(h('span', { class: 'sep', text: '/' }));
        if (i === parts.length - 1) crumb.append(h('span', { class: 'cur', text: p }));
        else crumb.append(h('button', { text: p, onclick: () => go(parts.slice(0, i + 1).join('/')) }));
      });
      const total = info.direct.length + info.subs.reduce((a, x) => a + x.items.length, 0);
      crumb.append(h('span', { class: 'n', text: `${total} 張` }));
      el.append(crumb);
    }
    const wrap = h('div', { class: 'sgroups' });
    if (!path) {
      const rec = recent.map(byId).filter(Boolean);
      if (rec.length) wrap.append(groupCard('Recent', rec.length, null, '🕘', () => go('__recent')));
    }
    sortFolders(info.subs).forEach(f => wrap.append(groupCard(f.name, f.items.length, f.cover, null, () => go(f.full), f.hasSub)));
    if (!path && info.direct.length) wrap.append(groupCard('未分組', info.direct.length, info.direct[0], null, () => go('__root')));
    if (wrap.children.length) el.append(wrap);
    if (path && info.direct.length) el.append(grid(sortItems(info.direct)));
    if (path) return;
    el.append(h('p', { class: 'hint', text: '點貼紙＝複製並放大，會動的貼紙在放大畫面裡會動，也可以存成 GIF；長按（電腦按右鍵）直接叫出選單。新貼紙用 pCloud App 存進貼紙資料夾就會出現。' }));
  }

  window.OM_stickers = { show() { render(); if (!fetchedOnce) loadList(false); } };
})();
