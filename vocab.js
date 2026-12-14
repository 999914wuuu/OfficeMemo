/* OfficeMemo — Vocab（單字卡＋新增到 Notion）v1.2
   資料來自 999glossary Worker，需要通關密碼（跟 OfficeMemo 雲端同步同一組） */
(() => {
  const OM = window.OM, { h, toast } = OM;
  const CACHE_KEY = 'om-vocab-cache', PREF_KEY = 'om-vocab-pref';

  /* ---------- 樣式 ---------- */
  if (!document.getElementById('vocabFonts')) {
    const l = document.createElement('link');
    l.id = 'vocabFonts'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Iansui&family=Kaisei+Opti:wght@700&display=swap';
    document.head.append(l);
  }
  const css = `
.vbar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:2px 0 8px}
.vsearch{position:relative;flex:1 1 auto;min-width:0}
.vsearch .field{width:100%}
.vres{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:5;background:var(--page);border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.15);max-height:50vh;overflow:auto;padding:4px}
.vres button{display:grid;grid-template-columns:1fr 1fr;gap:2px 10px;width:100%;text-align:left;border:none;background:transparent;padding:8px 10px;border-radius:8px;cursor:pointer;color:inherit;font-size:14px}
.vres button:hover{background:var(--soft)}
.vres small{grid-column:1/-1;color:var(--muted);font-size:11px}
.vres .note{padding:8px 10px;color:var(--muted);font-size:12px}
.vchips{display:flex;gap:6px;flex-wrap:wrap}
.pane[data-pane="vocab"] .ph{flex-wrap:nowrap}
.pane[data-pane="vocab"] .pt{flex:0 0 auto;padding-right:.3em;overflow:visible}
.vseg{flex:0 0 auto!important;min-width:0!important;margin:0!important}
.vseg button{padding:6px 14px;flex:0 0 auto}
.vrange{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:4px;justify-content:space-between;text-align:left}
.vrange span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vrange .car{flex:0 0 auto;color:var(--muted);font-size:11px}
.chip.ico{font-size:15px;padding-left:8px;padding-right:8px;flex:0 0 auto}
.vpanelhead{margin:0 0 6px}
#vocabRoot{padding-top:14px}
.vboard{display:flex;gap:10px;overflow-x:auto;padding:8px 2px 10px;border:1px solid var(--line);border-radius:12px;margin-bottom:8px;background:var(--field)}
.vcol{flex:0 0 150px;display:flex;flex-direction:column;gap:4px;padding:0 4px}
.vcol .head{border:none;background:transparent;text-align:left;font-weight:600;font-size:13px;padding:4px 2px;cursor:pointer;color:inherit;display:flex;justify-content:space-between}
.vcol .head span:last-child{color:var(--muted);font-weight:400;font-size:11px}
.vcol .chip{text-align:left;font-size:12px}
.vboardfoot{display:flex;gap:6px;justify-content:flex-end;margin:-2px 0 8px}
.vcard{perspective:1200px;cursor:pointer;flex:1 1 auto;min-height:230px;position:relative;margin:4px 0 10px;-webkit-tap-highlight-color:transparent}
.vinner{position:relative;height:100%;min-height:230px;transform-style:preserve-3d;transition:transform .5s cubic-bezier(.4,0,.2,1)}
.vinner.flip{transform:rotateY(180deg)}
.vface{position:absolute;inset:0;border:1px solid var(--line);border-radius:16px;background:color-mix(in srgb,var(--page) 92%,var(--accent));display:flex;flex-direction:column;align-items:center;justify-content:center;padding:28px 22px;text-align:center;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.vback{transform:rotateY(180deg)}
.vstars{position:absolute;inset:0;pointer-events:none}.vstars svg{position:absolute}
.vword{font-size:clamp(28px,3.4vw,46px);line-height:1.4;position:relative;overflow-wrap:anywhere}
.vword[lang="zh-Hant"]{font-family:"Iansui",var(--zh);letter-spacing:2px}
.vword[lang="ja"]{font-family:"Kaisei Opti",var(--ja);font-weight:700}
.vsub{font-size:14px;color:var(--muted);margin-top:8px;position:relative;white-space:pre-wrap;max-width:100%}
.vsub.memo{color:var(--ink);text-align:left;font-size:13px;line-height:1.6;max-height:7.5em;overflow:auto}
.vsub.cat{font-size:11px;margin-top:12px}
.vnav{display:flex;align-items:center;justify-content:space-between;gap:8px;font-family:var(--num);font-size:14px}
.vnav .ctr{color:var(--muted)}
.vnav.m{justify-content:center;font-size:12px}
.vnav .btn{min-width:44px;font-size:18px;line-height:1}
.vtools{display:flex;gap:6px;flex-wrap:nowrap;align-items:center;margin-bottom:8px}
.vtools .chip{white-space:nowrap}
.vform{display:flex;flex-direction:column;gap:10px}
.vform label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted)}
.vform .field{color:var(--ink);font-size:15px}
.vform .seg{margin:0}
.vcats{display:flex;gap:6px;flex-wrap:wrap;max-height:9.5em;overflow:auto;padding:2px}
.vdup{font-size:12px;color:var(--accent)}
.vdup:empty{display:none}
`;
  if (!document.getElementById('vocabCss')) {
    const st = document.createElement('style'); st.id = 'vocabCss'; st.textContent = css; document.head.append(st);
  }

  /* ---------- 分類看板（沿用單字卡網頁的分欄） ---------- */
  const BOARD = [
    ['投資', ['株式・相場', '委託投資・投資信託', '経済', '経済・市場', '指數・経済指標', '不動産', 'リスク']],
    ['財會・精算', ['会計・財務諸表・精算', '税務会計', 'IFRS17', 'IFRS18', '備金', '保険料']],
    ['經營會議・董事會', ['経営', 'BOD', 'MVV', 'リスク', '経済・市場']],
    ['商品・核保・理賠', ['保険・損サ', '再保険', '種目', '車險', '理賠', '保険料']],
    ['法遵・稽核', ['法務コンプラ', '内部監査', '苦情/顧客公平取扱', 'リスク']],
    ['人事', ['人事', '法務コンプラ', '内部監査', '苦情/顧客公平取扱']],
    ['永續', ['サステナ｜*', '不動産｜建築関連法規制']],
    ['IT・數位', ['IT', 'マーケティング']],
    ['共用', ['一般用語', 'コロケーション', '固有｜*', '機構', '旅行', '土木']],
  ];

  /* ---------- 狀態 ---------- */
  const pref = (() => { try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch (e) { return {}; } })();
  const savePref = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(pref)); } catch (e) {} };
  let cards = [], sources = [], loaded = false, loading = false, err = '';
  let src = pref.src || 'all', cats = [], q = '', lang = pref.lang || 'zh-tw', shuffled = false;
  let list = [], idx = 0, flipped = false, boardOpen = false, view = 'cards';
  let schema = null, schemaErr = '', addDb = pref.addDb || '', addCats = [];
  try { const c = JSON.parse(localStorage.getItem(CACHE_KEY)); if (c && Array.isArray(c.cards)) { cards = c.cards; sources = c.sources || []; } } catch (e) {}

  const root = () => document.getElementById('vocabRoot');

  async function api(path, opt) {
    if (!OM.pass()) throw new Error('nopass');
    const r = await OM.gl(path, opt);
    let j = null; try { j = await r.json(); } catch (e) {}
    if (r.status === 401) throw new Error('pass');
    if (!r.ok) throw new Error((j && j.error) || ('HTTP ' + r.status));
    return j;
  }
  const errText = e => e.message === 'nopass' ? '要先在「匯出 → 雲端同步」填好通關密碼，才能讀單字。'
    : e.message === 'pass' ? '通關密碼不對：999glossary Worker 的 PASSCODE 要跟 OfficeMemo 的一樣。'
    : '讀不到單字：' + e.message;

  async function load(force) {
    if (loading) return; if (loaded && !force) return;
    loading = true; err = ''; if (!cards.length) render();
    try {
      const j = await api('/');
      cards = j.cards || []; sources = j.sources || [];
      loaded = true;
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), cards, sources })); } catch (e) {}
    } catch (e) { err = errText(e); }
    loading = false; applyFilter(true); render();
  }

  /* ---------- 篩選 ---------- */
  const inSrc = () => src === 'all' ? cards : cards.filter(c => c.source === src);
  function allCats() { const s = new Set(); inSrc().forEach(c => (c.categories || []).forEach(x => s.add(x))); return [...s]; }
  function columns() {
    const all = allCats(), used = new Set();
    const cols = BOARD.map(([title, rules]) => {
      const items = []; items.short = {};
      rules.forEach(r => {
        const hits = r.endsWith('*') ? all.filter(c => c.startsWith(r.slice(0, -1))) : all.filter(c => c === r);
        hits.forEach(c => { if (!items.includes(c)) items.push(c); if (r.endsWith('*')) items.short[c] = c.slice(r.length - 1); used.add(c); });
      });
      return [title, items];
    });
    const rest = all.filter(c => !used.has(c)); rest.short = {}; if (rest.length) cols.push(['其他', rest]);
    return cols.filter(([, it]) => it.length);
  }
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function applyFilter(keepPos) {
    const keep = keepPos && list[idx];
    const all = allCats(); cats = cats.filter(c => all.includes(c));
    let r = inSrc();
    if (cats.length) r = r.filter(c => (c.categories || []).some(x => cats.includes(x)));
    const k = q.trim().toLowerCase();
    if (k) r = r.filter(c => [c['zh-tw'], c.jp, c.en, c.memo].some(v => (v || '').toLowerCase().includes(k)));
    list = shuffled ? shuffle(r) : r;
    idx = 0; flipped = false;
    if (keep) { const i = list.findIndex(c => c['zh-tw'] === keep['zh-tw'] && c.jp === keep.jp); if (i >= 0) idx = i; }
  }

  /* ---------- 星星（同一個字每次都一樣） ---------- */
  const STAR_C = ['#f09b86', '#6f80d4', '#cfb000', '#a31d1d', '#9fb38a', '#c3cbe6', '#a993ad', '#f4b3a6'];
  const SLOTS = [[4, 5], [22, 3], [46, 4], [70, 3], [88, 6], [3, 30], [91, 32], [2, 62], [92, 60], [6, 84], [26, 88], [52, 87], [74, 86], [90, 84]];
  const BSLOTS = [[4, 4], [22, 3], [46, 3], [70, 3], [92, 5], [3, 95], [95, 95]];
  const STAR = 'M50 6 L61.8 36.2 L94 38.2 L69 59 L77.3 91 L50 73.5 L22.7 91 L31 59 L6 38.2 L38.2 36.2 Z';
  const seed = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
  const rng = sd => () => { sd |= 0; sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let sid = 0;
  function stars(key, slots, minN) {
    const rand = rng(seed(key)), sl = [...slots];
    for (let i = sl.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [sl[i], sl[j]] = [sl[j], sl[i]]; }
    const n = Math.min(sl.length, minN + Math.floor(rand() * 4)); let out = '';
    for (let i = 0; i < n; i++) {
      const [x, y] = sl[i], big = slots === SLOTS && rand() < .3, size = big ? 30 + rand() * 18 : 12 + rand() * 14, rot = Math.round(rand() * 70 - 35);
      const c1 = STAR_C[Math.floor(rand() * STAR_C.length)]; let c2 = STAR_C[Math.floor(rand() * STAR_C.length)]; if (c2 === c1) c2 = STAR_C[(STAR_C.indexOf(c1) + 3) % STAR_C.length];
      const kind = rand(), id = 'vst' + (sid++); let defs = '', fill = c1;
      if (kind >= .45 && kind < .65) { defs = `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`; fill = `url(#${id})`; }
      else if (kind >= .65 && kind < .83) { defs = `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${c1}"/><path d="M0 7H14M7 0V14" stroke="#fbf4ea" stroke-width="2.4" opacity=".75"/></pattern>`; fill = `url(#${id})`; }
      else if (kind >= .83) { defs = `<pattern id="${id}" width="13" height="13" patternUnits="userSpaceOnUse"><rect width="13" height="13" fill="${c1}"/><circle cx="6.5" cy="6.5" r="2.6" fill="#fbf4ea" opacity=".85"/></pattern>`; fill = `url(#${id})`; }
      out += `<svg viewBox="0 0 100 100" style="left:calc(${x}% - ${size / 2}px);top:calc(${y}% - ${size / 2}px);width:${size}px;height:${size}px;transform:rotate(${rot}deg)"><defs>${defs}</defs><path d="${STAR}" fill="${fill}" stroke="${c1}" stroke-width="6" stroke-linejoin="round"/></svg>`;
    }
    return out;
  }

  /* ---------- 畫面：Cards ---------- */
  function renderCards(el) {
    if (err && !cards.length) { el.append(h('p', { class: 'hint', text: err }), h('div', { class: 'row' }, h('button', { class: 'btn sm', text: '重試', onclick: () => load(true) }))); return; }
    if (!cards.length) { el.append(h('p', { class: 'hint', text: loading ? '載入單字中…' : '還沒有單字。' })); return; }

    // 搜尋
    const res = h('div', { class: 'vres', hidden: true });
    const inp = h('input', { class: 'field', type: 'search', 'data-k': 'q', 'aria-label': '搜尋', value: q, autocomplete: 'off', enterkeyhint: 'search' });
    const showRes = () => {
      res.innerHTML = ''; if (!q.trim() || document.activeElement !== inp) { res.hidden = true; return; }
      res.hidden = false;
      if (!list.length) { res.append(h('div', { class: 'note', text: '目前範圍裡沒有符合的單字' })); return; }
      list.slice(0, 30).forEach((c, i) => {
        const b = h('button', {}, h('span', { text: c['zh-tw'] }), h('span', { lang: 'ja', text: c.jp }), h('small', { text: [c.source, (c.categories || []).join('、')].filter(Boolean).join(' · ') }));
        b.onmousedown = e => e.preventDefault();
        b.onclick = () => { idx = i; flipped = false; inp.blur(); res.hidden = true; renderCardOnly(); };
        res.append(b);
      });
      if (list.length > 30) res.append(h('div', { class: 'note', text: `另有 ${list.length - 30} 筆，可以再多打幾個字` }));
    };
    inp.addEventListener('input', () => { q = inp.value; applyFilter(); showRes(); renderCardOnly(); });
    inp.addEventListener('focus', showRes);
    inp.addEventListener('blur', () => setTimeout(() => { res.hidden = true; }, 150));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); if (e.key === 'Escape') { q = ''; inp.value = ''; applyFilter(); inp.blur(); render(); } });
    el.append(h('div', { class: 'vbar' }, h('div', { class: 'vsearch' }, inp, res)));

    // 一行工具：範圍（資料庫＋分類）、中日、隨機排序、抽一張
    const n = cats.length;
    const rangeText = [src === 'all' ? '' : src, n === 0 ? '' : n === 1 ? cats[0] : `${n} 類`].filter(Boolean).join(' · ') || '全部範圍';
    el.append(h('div', { class: 'vtools' },
      h('button', { class: 'chip vrange', 'aria-pressed': String(n > 0 || src !== 'all' || boardOpen), title: '範圍：資料庫和分類', onclick: () => { boardOpen = !boardOpen; render(); } },
        h('span', { text: rangeText }), h('span', { class: 'car', text: boardOpen ? '▴' : '▾' })),
      h('button', { class: 'chip', text: lang === 'zh-tw' ? '中→日' : '日→中', title: '切換正面的語言', onclick: () => { lang = lang === 'zh-tw' ? 'jp' : 'zh-tw'; pref.lang = lang; savePref(); flipped = false; render(); } }),
      h('button', { class: 'chip ico', 'aria-pressed': String(shuffled), text: '🔀', title: shuffled ? '隨機排序中（再按一次恢復原本順序）' : '隨機排序：打亂順序一張張看', onclick: () => { shuffled = !shuffled; applyFilter(); render(); toast(shuffled ? '已打亂順序' : '恢復原本順序'); } }),
      h('button', { class: 'chip ico', text: '🎲', title: '抽一張：直接跳到隨便一張', onclick: () => { if (list.length) { idx = Math.floor(Math.random() * list.length); flipped = false; renderCardOnly(); } } })));

    if (boardOpen) {
      const chips = h('div', { class: 'vchips' });
      if (sources.length > 1) ['all', ...sources].forEach(s => chips.append(h('button', { class: 'chip', 'aria-pressed': String(src === s), text: s === 'all' ? '全部資料庫' : s, onclick: () => { src = s; pref.src = s; savePref(); applyFilter(); render(); } })));
      el.append(h('div', { class: 'vpanelhead' }, chips));
      const board = h('div', { class: 'vboard' });
      columns().forEach(([title, items]) => {
        const on = items.filter(c => cats.includes(c)).length, allOn = on === items.length;
        const col = h('div', { class: 'vcol' }, h('button', { class: 'head', onclick: () => { cats = allOn ? cats.filter(c => !items.includes(c)) : [...new Set([...cats, ...items])]; applyFilter(); render(); } }, h('span', { text: title }), h('span', { text: (on ? on + '/' : '') + items.length })));
        items.forEach(c => col.append(h('button', { class: 'chip', 'aria-pressed': String(cats.includes(c)), text: items.short[c] || c, onclick: () => { cats = cats.includes(c) ? cats.filter(x => x !== c) : [...cats, c]; applyFilter(); render(); } })));
        board.append(col);
      });
      el.append(board, h('div', { class: 'vboardfoot' },
        h('button', { class: 'btn ghost sm', text: loading ? '讀取中…' : '↻ 重新讀取', title: '重新讀取 Notion', style: 'margin-right:auto', onclick: () => load(true) }),
        h('button', { class: 'btn ghost sm', text: '清除', onclick: () => { cats = []; src = 'all'; pref.src = 'all'; savePref(); applyFilter(); render(); } }),
        h('button', { class: 'btn primary sm', text: '完成', onclick: () => { boardOpen = false; render(); } })));
    }
    if (err) el.append(h('p', { class: 'hint', text: err }));

    el.append(h('div', { id: 'vcardBox', style: 'display:flex;flex-direction:column;flex:1 1 auto;min-height:0' }));
    renderCardOnly();
  }

  function renderCardOnly() {
    const box = document.getElementById('vcardBox'); if (!box) return; box.innerHTML = '';
    if (!list.length) { box.append(h('p', { class: 'hint', text: '這個範圍沒有單字，換個分類或搜尋看看。' })); return; }
    const c = list[idx], ans = lang === 'zh-tw' ? 'jp' : 'zh-tw', key = (c.source || '') + '|' + c['zh-tw'] + '|' + c.jp;
    const lg = l => l === 'jp' ? 'ja' : 'zh-Hant';
    const front = h('div', { class: 'vface' }, h('div', { class: 'vstars' }), h('div', { class: 'vword', lang: lg(lang), text: c[lang] || '' }));
    front.firstChild.innerHTML = stars(key, SLOTS, 4);
    const back = h('div', { class: 'vface vback' }, h('div', { class: 'vstars' }), h('div', { class: 'vword', lang: lg(ans), text: c[ans] || '' }));
    back.firstChild.innerHTML = stars(key + '*', BSLOTS, 3);
    if (c.en) back.append(h('div', { class: 'vsub', text: c.en }));
    if (c.memo) back.append(h('div', { class: 'vsub memo', text: c.memo }));
    back.append(h('div', { class: 'vsub cat', text: (c.categories || []).join(' / ') + (c.source ? '  ·  ' + c.source : '') }));
    const inner = h('div', { class: 'vinner' + (flipped ? ' flip' : '') }, front, back);
    const card = h('div', { class: 'vcard', title: OM.isMobile() ? '點一下翻面，左右滑換卡' : '點一下翻面（空白鍵）' }, inner);
    const go = d => { idx = (idx + d + list.length) % list.length; flipped = false; renderCardOnly(); };
    // 手機：在卡片上左右滑換卡（不會切到別的分頁）
    let tx = null, ty = 0, swiped = false;
    card.addEventListener('touchstart', e => { e.stopPropagation(); if (e.touches.length !== 1) { tx = null; return; } tx = e.touches[0].clientX; ty = e.touches[0].clientY; swiped = false; }, { passive: true });
    card.addEventListener('touchend', e => {
      e.stopPropagation(); if (tx === null) return;
      const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiped = true; go(dx < 0 ? 1 : -1); }
    }, { passive: true });
    card.onclick = () => { if (swiped) { swiped = false; return; } flipped = !flipped; inner.classList.toggle('flip', flipped); };
    const ctr = h('span', { class: 'ctr', text: `${idx + 1} / ${list.length}` });
    box.append(card, OM.isMobile() ? h('div', { class: 'vnav m' }, ctr) : h('div', { class: 'vnav' },
      h('button', { class: 'btn sm', text: '‹', title: '上一張（←）', 'aria-label': '上一張', onclick: () => go(-1) }),
      ctr,
      h('button', { class: 'btn sm', text: '›', title: '下一張（→）', 'aria-label': '下一張', onclick: () => go(1) })));
    box._go = go;
  }

  /* ---------- 畫面：Add ---------- */
  async function loadSchema(force) {
    if (schema && !force) return;
    schemaErr = '';
    try { const j = await api('/vocab/schema'); schema = j.dbs || []; if (!schema.some(d => d.name === addDb)) addDb = (schema.find(d => d.name === 'General') || schema[0] || {}).name || ''; }
    catch (e) { schemaErr = e.message === 'nopass' || e.message === 'pass' ? errText(e) : '讀不到資料庫欄位：' + e.message; }
    if (view === 'add') render();
  }
  const draft = { zh: '', jp: '', en: '', memo: '', newCat: '' };
  function renderAdd(el) {
    if (!schema) { el.append(h('p', { class: 'hint', text: schemaErr || '載入資料庫欄位中…' })); if (schemaErr) el.append(h('button', { class: 'btn sm', text: '重試', onclick: () => loadSchema(true) })); else loadSchema(); return; }
    const db = schema.find(d => d.name === addDb) || schema[0];
    const f = h('div', { class: 'vform' });
    f.append(h('div', { class: 'seg' }, ...schema.map(d => h('button', { 'aria-selected': String(d.name === addDb), text: d.name, onclick: () => { addDb = d.name; pref.addDb = d.name; savePref(); addCats = []; render(); } }))));
    const dup = h('div', { class: 'vdup' });
    const checkDup = () => {
      const z = draft.zh.trim(), j = draft.jp.trim(), hit = cards.find(c => (z && c['zh-tw'] === z) || (j && c.jp === j));
      dup.textContent = hit ? `已經有了：${hit['zh-tw']}｜${hit.jp}（${hit.source}）` : '';
    };
    const field = (k, label, ph, opt = {}) => {
      const inp = h(opt.area ? 'textarea' : 'input', { class: 'field', placeholder: ph, 'data-k': k, value: opt.area ? null : draft[k], lang: opt.lang || null });
      if (opt.area) inp.value = draft[k];
      inp.addEventListener('input', () => { draft[k] = inp.value; if (k === 'zh' || k === 'jp') checkDup(); });
      return h('label', {}, label, inp);
    };
    f.append(field('zh', 'zh-tw', '中文'), field('jp', 'jp', '日文', { lang: 'ja' }), dup, field('en', 'en', '英文（可不填）'), field('memo', 'memo', '定義、用法、易混淆的詞（可不填）', { area: true }));
    const cbox = h('div', { class: 'vcats' });
    const opts = [...new Set([...(db.cats || []), ...addCats])];
    opts.forEach(c => cbox.append(h('button', { class: 'chip', 'aria-pressed': String(addCats.includes(c)), text: c, onclick: () => { addCats = addCats.includes(c) ? addCats.filter(x => x !== c) : [...addCats, c]; render(); } })));
    const nc = h('input', { class: 'field', placeholder: '沒有適合的分類就打新的', 'data-k': 'newCat', value: draft.newCat });
    nc.addEventListener('input', () => { draft.newCat = nc.value; });
    const addNew = () => { const v = draft.newCat.trim(); if (!v) return; if (!addCats.includes(v)) addCats.push(v); draft.newCat = ''; render(); };
    nc.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addNew(); } });
    f.append(h('label', {}, `Category（${db.name}）`, cbox), h('div', { class: 'add' }, nc, h('button', { class: 'btn', text: '加分類', onclick: addNew })));
    const st = h('div', { class: 'hint' });
    const sub = h('button', { class: 'btn primary', text: `新增到 ${db.name}` });
    sub.onclick = async () => {
      if (!draft.zh.trim() && !draft.jp.trim()) { toast('中文或日文至少填一個'); return; }
      if (draft.newCat.trim()) addNew();
      sub.disabled = true; st.textContent = '寫進 Notion 中…';
      try {
        const j = await api('/vocab/add', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ db: db.name, zh: draft.zh.trim(), jp: draft.jp.trim(), en: draft.en.trim(), memo: draft.memo.trim(), cats: addCats }) });
        if (j.card) { cards.push(j.card); try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), cards, sources })); } catch (e) {} applyFilter(true); }
        addCats.forEach(c => { if (!(db.cats || []).includes(c)) (db.cats = db.cats || []).push(c); });
        toast(`已新增：${draft.zh || draft.jp}`);
        draft.zh = draft.jp = draft.en = draft.memo = ''; render();
        const first = root().querySelector('.vform input'); first && first.focus();
      } catch (e) { sub.disabled = false; st.textContent = e.message === 'nopass' || e.message === 'pass' ? errText(e) : '新增失敗：' + e.message; }
    };
    f.append(h('div', { class: 'row' }, sub), st, h('p', { class: 'hint', text: '分類會保留到下一個字，連續新增同一類的字比較快。' }));
    el.append(f);
    checkDup();
  }

  /* ---------- 共用 ---------- */
  function render() {
    const el = root(); if (!el) return;
    document.querySelectorAll('[data-vseg]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.vseg === view)));
    const focusId = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    el.innerHTML = '';
    if (view === 'add') renderAdd(el); else renderCards(el);
    if (focusId) { const f = el.querySelector(`[data-k="${focusId}"]`); if (f) { f.focus(); try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) {} } }
  }
  document.querySelectorAll('[data-vseg]').forEach(b => b.onclick = () => { view = b.dataset.vseg; render(); if (view === 'add') loadSchema(); });

  // 鍵盤：Vocab 分頁、Cards 畫面、沒在打字時
  document.addEventListener('keydown', e => {
    const pane = document.querySelector('.pane[data-pane="vocab"]');
    if (!pane || !pane.classList.contains('on') || view !== 'cards' || !list.length) return;
    if ([...document.querySelectorAll('dialog')].some(d => d.open)) return;
    const a = document.activeElement; if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)) return;
    const box = document.getElementById('vcardBox');
    if (e.key === ' ') { e.preventDefault(); const i = box && box.querySelector('.vinner'); if (i) { flipped = !flipped; i.classList.toggle('flip', flipped); } }
    else if (e.key === 'ArrowRight' && box && box._go) { e.preventDefault(); box._go(1); }
    else if (e.key === 'ArrowLeft' && box && box._go) { e.preventDefault(); box._go(-1); }
  });

  applyFilter();
  window.OM_vocab = { show() { render(); load(false); } };
})();
