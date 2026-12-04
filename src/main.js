import './style.css';
import { PROFILE } from './data/profile.js';
import { createDeskScene, inferMoodByTime, shouldMainLightBeOnByTime } from './scene/DeskScene.js';

const { identity, capabilities, projects, experiences, articles, contact, toolbox = [] } = PROFILE;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (s, r = document) => r.querySelector(s);
const h = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};
const chips = (a) => `<div class="chips">${a.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>`;

// ---------- iOS 风格图标 ----------
let uid = 0;
const ICONS = {
  about: { g: ['#6ad0ff', '#2f7bff'], body: '<circle cx="32" cy="24" r="9.5" fill="#fff"/><path d="M13 54c2-12 10-18 19-18s17 6 19 18z" fill="#fff"/>' },
  projects: {
    g: ['#ffb36b', '#ff6a3d'],
    body: '<rect x="14" y="17" width="30" height="22" rx="5" fill="#fff" opacity=".5" transform="rotate(-8 29 28)"/><rect x="19" y="23" width="30" height="24" rx="5" fill="#fff"/>',
  },
  capabilities: {
    g: ['#c78bff', '#6a5cff'],
    body: '<path d="M32 10l5 15 15 5-15 5-5 15-5-15-15-5 15-5z" fill="#fff"/><circle cx="48" cy="16" r="3.5" fill="#fff" opacity=".8"/>',
  },
  experience: {
    g: ['#6ee58f', '#17a864'],
    body: '<path d="M22 14v36" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/><g fill="#fff"><circle cx="22" cy="18" r="5"/><circle cx="22" cy="32" r="5"/><circle cx="22" cy="46" r="5"/></g><g stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M34 18h16M34 32h12M34 46h16"/></g>',
  },
  notes: {
    g: ['#ffe07a', '#ffb800'],
    body: '<rect x="16" y="12" width="32" height="40" rx="6" fill="#fff"/><g stroke="#e3a500" stroke-width="3" stroke-linecap="round"><path d="M23 24h18M23 33h18M23 42h10"/></g>',
  },
  contact: {
    g: ['#5df08a', '#14b34c'],
    body: '<path d="M32 13c-11 0-19 7-19 16 0 5 3 9 7 12l-2 9 10-5c1 .2 3 .3 4 .3 11 0 19-7 19-16.3S43 13 32 13z" fill="#fff"/>',
  },
  mail: { g: ['#6ad0ff', '#2f7bff'], body: '<rect x="12" y="19" width="40" height="27" rx="5" fill="#fff"/><path d="M13 24l19 13 19-13" stroke="#2f7bff" stroke-width="3" fill="none" stroke-linejoin="round"/>' },
  github: { g: ['#4a4a52', '#16161a'], body: '<text x="32" y="43" text-anchor="middle" font-size="30" font-weight="800" fill="#fff" font-family="Inter,sans-serif">GH</text>' },
  jike: { g: ['#ffe45e', '#ffc800'], body: '<text x="32" y="44" text-anchor="middle" font-size="32" font-weight="900" fill="#1c1c1e" font-family="Noto Sans SC,sans-serif">即</text>' },
  linkedin: { g: ['#3aa0ff', '#0a66c2'], body: '<text x="32" y="44" text-anchor="middle" font-size="30" font-weight="800" fill="#fff" font-family="Inter,sans-serif">in</text>' },
};
function icon(kind) {
  const { g, body } = ICONS[kind];
  const id = `i${(uid += 1)}`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset="1" stop-color="${g[1]}"/></linearGradient><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="${id}c"><rect width="64" height="64" rx="14.4"/></clipPath></defs><g clip-path="url(#${id}c)"><rect width="64" height="64" fill="url(#${id})"/>${body}<ellipse cx="32" cy="2" rx="46" ry="26" fill="url(#${id}s)"/></g></svg>`;
}

// ---------- 实时日期与时钟（已移除顶部状态栏，直接融合在周几日期后） ----------
function formatDateTime(d = new Date()) {
  const timeStr = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  const dateStr = `周${'日一二三四五六'[d.getDay()]} · ${d.getMonth() + 1}月${d.getDate()}日 · ${timeStr}`;
  return { timeStr, dateStr };
}

const accents = ['#ff6a3d', '#2f7bff', '#17a864'];
const capColors = ['#ff9f0a', '#af52de', '#30b36b', '#2f7bff'];

const APPS = {
  about: { title: '关于我', sub: '自我介绍与定位', root: () => aboutPage() },
  projects: { title: '作品集', sub: 'AI 代表项目拆解', root: () => projectsPage() },
  capabilities: { title: '能力', sub: '四维产品方法论', root: () => capsPage() },
  experience: { title: '实践', sub: '项目进展与验收', root: () => expPage() },
  notes: { title: '手记', sub: '原型迭代记录', root: () => notesPage() },
  contact: { title: '联系我', sub: '交流与合作方式', root: () => contactPage() },
};
const hasContact = Boolean(contact.email || contact.wechat || contact.socials.length);
const ORDER = Object.keys(APPS).filter((id) => id !== 'contact' || hasContact);

// ---------- 外部主屏（方案 A：默认收起的极简灵动胶囊，把大视野留给 3D 卧室） ----------
$('#home').innerHTML = `
  <div class="homedate" id="homedate">${formatDateTime().dateStr}</div>
  <section class="widget glass is-collapsed" id="intro-widget">
    <div class="widget__bar">
      <div class="avatar">${esc(identity.name[0])}</div>
      <div class="widget__id">
        <b>${esc(identity.name)}</b>
        <small>${esc(identity.role)}</small>
      </div>
      <button class="widget__enter" type="button" data-enter-computer title="进入 3D 电脑桌面">
        进入电脑 <span>→</span>
      </button>
      <button
        class="widget__toggle"
        type="button"
        id="widget-toggle"
        aria-expanded="false"
        aria-controls="widget-extra"
        title="展开 / 收起个人简介"
      >简介 ▾</button>
    </div>
    <div class="widget__extra" id="widget-extra" hidden>
      <div class="widget__meta-row">
        <span class="live"><i></i>${esc(identity.status)}</span>
      </div>
      <h2>${esc(identity.headline)}</h2>
      <div class="widget__metrics">${identity.metrics.map((m) => `<div><b>${esc(m.value)}</b><span>${esc(m.label)}</span></div>`).join('')}</div>
    </div>
  </section>`;

const tick = () => {
  const { timeStr, dateStr } = formatDateTime();
  const homeDateEl = $('#homedate');
  if (homeDateEl) homeDateEl.textContent = dateStr;
  const osClock = $('#os-clock');
  if (osClock) osClock.textContent = timeStr;
};
tick();
setInterval(tick, 15000);

// ---------- 电脑内主桌面（6 个液态玻璃 App 图标） ----------
$('#os-home').innerHTML = `
  <div class="os-home__inner">
    <div class="os-banner glass">
      <div class="os-banner__left">
        <div class="avatar">${esc(identity.name[0])}</div>
        <div>
          <b>${esc(identity.name)} 的工作台</b>
          <small>${esc(identity.role)} · 点击下方程序浏览全部内容</small>
        </div>
      </div>
      <span class="live"><i></i>${esc(identity.status)}</span>
    </div>
    <section class="os-grid">
      ${ORDER.map(
        (id) => `
        <button class="appicon" type="button" data-open-app="${id}">
          <span class="appicon__img">${icon(id)}</span>
          <span class="appicon__label">${esc(APPS[id].title)}</span>
          <span class="appicon__sub">${esc(APPS[id].sub)}</span>
        </button>`
      ).join('')}
    </section>
  </div>`;

const dockItems = [
  ...(contact.email ? [{ k: 'mail', label: '邮件', href: `mailto:${contact.email}` }] : []),
  ...contact.socials.map((s) => ({
    k: s.label.toLowerCase().includes('github') ? 'github' : s.label.includes('即刻') ? 'jike' : 'linkedin',
    label: s.label,
    href: s.url,
  })),
];
const dockEl = $('#dock');
dockEl.hidden = dockItems.length === 0;
dockEl.innerHTML = dockItems
  .map(
    (d) =>
      `<a class="dockicon" href="${esc(d.href)}" ${d.href.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''} aria-label="${esc(d.label)}">${icon(d.k)}<span>${esc(d.label)}</span></a>`
  )
  .join('');

// ---------- 二级 / 三级页面内容构建 ----------
const card = (title, inner) => `<div class="card">${title ? `<h4>${esc(title)}</h4>` : ''}${inner}</div>`;
const kpiRow = (list) => `<div class="kpis">${list.map((m) => `<div class="kpi"><b>${esc(m.value)}</b><span>${esc(m.label)}</span></div>`).join('')}</div>`;
const ul = (a) => `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

function list(items, row, tap) {
  const g = h('<div class="group"></div>');
  items.forEach((it, i) => {
    const b = h(`<button class="lrow" type="button">${row(it, i)}<span class="chev">›</span></button>`);
    b.addEventListener('click', () => tap(it, i));
    g.append(b);
  });
  return g;
}
const wrap = (html) => h(`<div class="stack">${html}</div>`);

function aboutPage() {
  return [
    wrap(
      `<div class="hero-card"><div class="avatar big">${esc(identity.name[0])}</div><h2>${esc(identity.name)}</h2><p class="hero-card__role">${esc(identity.role)}</p><span class="pill"><i></i>${esc(identity.status)}</span></div>`
    ),
    wrap(`<p class="big">${esc(identity.headline)}</p><p class="body">${esc(identity.subheadline)}</p>`),
    wrap(kpiRow(identity.metrics)),
  ];
}

function caseSections(detail) {
  return [
    wrap(card('场景', `<p>${esc(detail.background)}</p>`)),
    wrap(card('我的角色', `<p>${esc(detail.role)}</p>`)),
    wrap(card('方案与取舍', ul(detail.architecture))),
    wrap(card('一次具体迭代', `<p>${esc(detail.iteration)}</p>`)),
    wrap(card('验证结果', ul(detail.results))),
  ];
}

function projectDetail(p) {
  return [
    wrap(`<span class="eyebrow">${esc(p.category)} · ${esc(p.period)}</span><p class="lead">${esc(p.subtitle)}</p>${kpiRow(p.metrics)}`),
    ...caseSections(p.detail),
    wrap(chips(p.stack)),
  ];
}
function projectsPage() {
  const g = h('<div class="stack"></div>');
  projects.forEach((p, i) => {
    const b = h(`<button class="pcard" type="button" style="--c:${accents[i % 3]}">
      <div class="pcard__top"><span>0${i + 1}</span><em>${esc(p.category)}</em></div>
      <h3>${esc(p.title)}</h3><p>${esc(p.subtitle)}</p>
      <div class="pcard__k">${p.metrics.map((m) => `<span><b>${esc(m.value)}</b>${esc(m.label)}</span>`).join('')}</div></button>`);
    b.addEventListener('click', () => push(p.title.split('—')[0].trim(), projectDetail(p)));
    g.append(b);
  });
  return [g];
}

function capsPage() {
  return [
    wrap(`<p class="body">四个维度的方法论与实战，点开查看具体做法。</p>`),
    list(
      capabilities,
      (c, i) =>
        `<span class="ico" style="background:${capColors[i % 4]}">${i + 1}</span><span class="lrow__t"><b>${esc(c.title)}</b><small>${esc(c.summary)}</small></span>`,
      (c) =>
        push(c.title, [
          wrap(`<span class="eyebrow">${esc(c.tag)}</span><p class="lead">${esc(c.summary)}</p>`),
          wrap(card('我是怎么做的', ul(c.highlights))),
          wrap(chips(c.tools)),
        ])
    ),
  ];
}

function expPage() {
  return [
    list(
      experiences,
      (e) => `<span class="lrow__t"><b>${esc(e.company)}</b><small>${esc(e.title)} · ${esc(e.period)}</small></span>`,
      (e) =>
        push(e.company, [
          wrap(`<span class="eyebrow">${esc(e.period)}</span><p class="lead">${esc(e.title)}</p>${card('', `<p>${esc(e.summary)}</p>`)}`),
          ...(e.detail ? caseSections(e.detail) : []),
          wrap(chips(e.tags)),
        ])
    ),
  ];
}

function notesPage() {
  return [
    list(
      articles,
      (a) => `<span class="lrow__t"><b>${esc(a.title)}</b><small>${esc(a.tag)} · ${esc(a.readTime)}</small></span>`,
      (a) =>
        push('手记', [
          wrap(
            `<span class="eyebrow">${esc(a.tag)} · ${esc(a.readTime)}</span><h2 class="art-title">${esc(a.title)}</h2>${a.content.map((c) => `<p class="body">${esc(c)}</p>`).join('')}`
          ),
        ])
    ),
  ];
}

function contactPage() {
  const g = h('<div class="stack"></div>');
  const email = esc(contact.email);
  const wechat = esc(contact.wechat);
  const hasBtns = Boolean(email || wechat);
  g.innerHTML = `
    <div class="card"><p>${esc(contact.availability)}</p>
      ${hasBtns ? `<div class="btns">
        ${email ? `<a class="btn btn--primary" href="mailto:${email}">发送邮件</a><button class="btn" type="button" data-copy="${email}">复制邮箱</button>` : ''}
        ${wechat ? `<button class="btn" type="button" data-copy="${wechat}">复制微信</button>` : ''}
      </div>` : ''}
      ${email ? `<div class="kv"><span>邮箱</span><em>${email}</em></div>` : ''}
      ${wechat ? `<div class="kv"><span>微信</span><em>${wechat}</em></div>` : ''}
    </div>
    ${contact.socials.length ? `<div class="group">${contact.socials.map((s) => `<a class="lrow" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><span class="lrow__t"><b>${esc(s.label)}</b><small>${esc(s.handle)}</small></span><span class="chev">›</span></a>`).join('')}</div>` : ''}`;
  return [g];
}

// ---------- 电脑进入/退出 + 电脑内 App 导航栈 ----------
const computerEl = $('#computer');
const osHomeEl = $('#os-home');
const appEl = $('#app');

let inComputer = false;
let isTransitioning = false;
let currentApp = null;
let stack = [];
let scene = null;
const EASE = 'cubic-bezier(.2,.85,.2,1)';

function makePage(title, nodes) {
  const p = h(`<div class="page"><div class="page__scroll"><h1 class="large">${esc(title)}</h1><div class="page__c"></div></div></div>`);
  const c = $('.page__c', p);
  [].concat(nodes).forEach((n) => c.append(n));
  $('.page__scroll', p).addEventListener('scroll', syncNav, { passive: true });
  p._title = title;
  return p;
}

function syncNav() {
  const top = stack[stack.length - 1];
  if (!top) return;
  const y = $('.page__scroll', top).scrollTop;
  const navBar = $('.nav', appEl);
  if (navBar) navBar.classList.toggle('is-scrolled', y > 18);
  $('.nav__title', appEl).style.opacity = y > 30 ? 1 : 0;
  $('.nav__title', appEl).textContent = top._title;
  $('.nav__back span', appEl).textContent = stack.length > 1 ? stack[stack.length - 2]._title : '电脑桌面';
}

function push(title, nodes) {
  const prev = stack[stack.length - 1];
  const p = makePage(title, nodes);
  $('.pages', appEl).append(p);
  stack.push(p);
  p.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 400, easing: EASE });
  prev.style.transition = 'transform .4s cubic-bezier(.2,.85,.2,1), opacity .28s';
  prev.style.transform = 'translateX(-24%)';
  prev.style.opacity = '0';
  prev.style.pointerEvents = 'none';
  syncNav();
}

function back() {
  if (!currentApp) return exitComputer();
  if (stack.length <= 1) return closeAppToOsHome();
  const top = stack.pop();
  const prev = stack[stack.length - 1];
  prev.style.transform = '';
  prev.style.opacity = '';
  prev.style.pointerEvents = '';
  top.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 340, easing: EASE, fill: 'forwards' }).onfinish = () => top.remove();
  syncNav();
}

function openAppInComputer(id, animate = true) {
  if (!APPS[id]) return;
  currentApp = id;
  const app = APPS[id];
  appEl.innerHTML = `<div class="app__inner">
    <div class="nav">
      <button class="nav__back" type="button" aria-label="返回">‹ <span>电脑桌面</span></button>
      <b class="nav__title"></b>
      <button class="nav__desk" type="button" data-exit-computer>返回办公桌</button>
    </div>
    <div class="pages"></div>
  </div>`;
  appEl.hidden = false;
  osHomeEl.classList.add('is-behind');
  stack = [];
  const root = makePage(app.title, app.root());
  $('.pages', appEl).append(root);
  stack.push(root);
  syncNav();
  $('.nav__back', appEl).addEventListener('click', back);

  if (animate) {
    appEl.animate(
      [
        { transform: 'scale(.92)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 320, easing: EASE }
    );
  }
}

function closeAppToOsHome() {
  if (!currentApp) return;
  osHomeEl.classList.remove('is-behind');
  const a = appEl.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: 'scale(.94)', opacity: 0 },
    ],
    { duration: 240, easing: 'ease-in', fill: 'forwards' }
  );
  a.onfinish = () => {
    appEl.hidden = true;
    appEl.innerHTML = '';
    a.cancel();
    currentApp = null;
    stack = [];
  };
}

function enterComputer(initialAppId = null) {
  if (inComputer || isTransitioning) {
    if (inComputer && initialAppId) openAppInComputer(initialAppId, true);
    return;
  }
  isTransitioning = true;
  $('#scene-tip').hidden = true;
  document.body.classList.add('in-computer');

  const showOs = () => {
    inComputer = true;
    isTransitioning = false;
    computerEl.hidden = false;
    if (initialAppId && APPS[initialAppId]) {
      openAppInComputer(initialAppId, false);
    } else {
      appEl.hidden = true;
      osHomeEl.classList.remove('is-behind');
      currentApp = null;
      stack = [];
    }
    computerEl.animate(
      [
        { transform: 'scale(.88)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 340, easing: EASE }
    );
    setTimeout(() => {
      if (inComputer) scene?.setPaused(true);
    }, 360);
  };

  if (scene?.zoomToMonitor) {
    scene.zoomToMonitor(showOs);
  } else {
    showOs();
  }
}

function exitComputer() {
  if (!inComputer || isTransitioning) return;
  isTransitioning = true;
  const a = computerEl.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: 'scale(.9)', opacity: 0 },
    ],
    { duration: 240, easing: 'ease-in', fill: 'forwards' }
  );
  a.onfinish = () => {
    computerEl.hidden = true;
    appEl.hidden = true;
    appEl.innerHTML = '';
    osHomeEl.classList.remove('is-behind');
    a.cancel();
    inComputer = false;
    currentApp = null;
    stack = [];
    document.body.classList.remove('in-computer');
    if (scene?.zoomOut) {
      scene.zoomOut(() => {
        isTransitioning = false;
      });
    } else {
      isTransitioning = false;
    }
  };
}

$('#os-exit-btn')?.addEventListener('click', exitComputer);
// ---------- MacBook Pro「AI 工具箱」液态玻璃轻浮层 ----------
const toolboxEl = $('#toolbox-card');
if (toolboxEl) {
  toolboxEl.innerHTML = `
    <div class="toolbox__head">
      <div>
        <span class="toolbox__eyebrow">MACBOOK PRO // DAILY STACK</span>
        <h3>我的 AI 产品工具箱</h3>
      </div>
      <button class="toolbox__close" type="button" id="toolbox-close" aria-label="收起工具箱">✕</button>
    </div>
    <div class="toolbox__list">
      ${toolbox
        .map(
          (item) => `
          <div class="toolbox__row">
            <div>
              <b>${esc(item.name)}</b>
              <small>${esc(item.role)}</small>
            </div>
            <span class="toolbox__badge">${esc(item.badge)}</span>
          </div>`
        )
        .join('')}
    </div>`;
}

function closeToolbox() {
  if (!toolboxEl || toolboxEl.hidden) return;
  toolboxEl.hidden = true;
  scene?.setMacbookOpen?.(false);
}

$('#toolbox-close')?.addEventListener('click', closeToolbox);

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (inComputer) back();
    else if (toolboxEl && !toolboxEl.hidden) closeToolbox();
  }
});

// ---------- 全局点击、复制与液态高光 ----------
const toast = $('#toast');
let toastT;
const say = (m) => {
  toast.textContent = m;
  toast.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (toast.hidden = true), 2200);
};

// ---------- 氛围切换（清晨 / 正午 / 落日 / 深夜）与卧室主灯 ----------
const MOOD_LABELS = { morning: '清晨暖阳', noon: '明媚正午', sunset: '落日橘光', night: '深夜微光' };
const mainLightBtn = $('#main-light-btn');

function syncMoodUI(mood, notify = false) {
  document.body.dataset.mood = mood;
  document.querySelectorAll('.mood-btn[data-mood]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.mood === mood);
  });
  if (notify) say(`已切换卧室氛围：${MOOD_LABELS[mood] || mood}`);
}

function syncLightUI({ on, manual }) {
  if (!mainLightBtn) return;
  mainLightBtn.classList.toggle('is-active', !!on);
  mainLightBtn.textContent = on ? '💡 主灯开' : '🌑 主灯关';
  mainLightBtn.title = manual
    ? '卧室主灯（已手动接管，点击切换开关）'
    : '卧室主灯（自动定时：07:00-08:00 与 17:00-23:00 自动开启）';
}

// 启动时按本地真实时间自动同步天色与主灯状态
syncMoodUI(inferMoodByTime(), false);
syncLightUI({ on: shouldMainLightBeOnByTime(), manual: false });

document.addEventListener('click', (e) => {
  const toggleBtn = e.target.closest('#widget-toggle');
  if (toggleBtn) {
    const widget = $('#intro-widget');
    const extra = $('#widget-extra');
    if (widget && extra) {
      const willExpand = extra.hidden;
      extra.hidden = !willExpand;
      widget.classList.toggle('is-collapsed', !willExpand);
      toggleBtn.setAttribute('aria-expanded', String(willExpand));
      toggleBtn.textContent = willExpand ? '收起 ▴' : '简介 ▾';
    }
    return;
  }
  if (e.target.closest('#now-mood-btn')) {
    if (!scene?.resetToNow) return;
    const { mood } = scene.resetToNow();
    syncMoodUI(mood, false);
    const { timeStr } = formatDateTime();
    say(`🕒 已回到此刻（${timeStr} · ${MOOD_LABELS[mood] || mood}，主灯恢复自动定时）`);
    return;
  }
  if (e.target.closest('#main-light-btn')) {
    if (!scene?.setMainLight) return;
    const next = !scene.getMainLight();
    scene.setMainLight(next, true);
    say(next ? '💡 已手动打开卧室主灯（暂停自动定时）' : '🌑 已手动关闭卧室主灯（暂停自动定时）');
    return;
  }
  const moodBtn = e.target.closest('[data-mood]');
  if (moodBtn && moodBtn.classList.contains('mood-btn')) {
    const mood = moodBtn.dataset.mood;
    scene?.setMood?.(mood);
    syncMoodUI(mood, true);
    return;
  }
  if (e.target.closest('[data-enter-computer]')) return enterComputer(null);
  if (e.target.closest('[data-exit-computer]')) return exitComputer();
  const openBtn = e.target.closest('[data-open-app]');
  if (openBtn) return openAppInComputer(openBtn.dataset.openApp, true);
  const copy = e.target.closest('[data-copy]');
  if (copy) {
    navigator.clipboard?.writeText(copy.dataset.copy).then(
      () => say(`已复制：${copy.dataset.copy}`),
      () => say(`请手动复制：${copy.dataset.copy}`)
    );
  }
});

document.addEventListener(
  'pointermove',
  (e) => {
    const g = e.target.closest?.('.glass, .appicon__img, .pcard, .lrow, .btn');
    if (!g) return;
    const r = g.getBoundingClientRect();
    g.style.setProperty('--mx', `${e.clientX - r.left}px`);
    g.style.setProperty('--my', `${e.clientY - r.top}px`);
  },
  { passive: true }
);

// ---------- 3D 温馨卧室场景绑定 ----------
const tip = $('#scene-tip');
scene = createDeskScene({
  canvas: $('#scene'),
  container: $('#stage'),
  onHover: (label, x, y) => {
    if (!label || inComputer || isTransitioning) return (tip.hidden = true);
    tip.textContent = label;
    tip.style.transform = `translate(${x + 16}px, ${y + 16}px)`;
    tip.hidden = false;
  },
  onPick: (target) => {
    closeToolbox();
    if (target === 'contact' && !hasContact) {
      say('☕ 喝杯热拿铁休息一下（联系方式待补充）');
      return;
    }
    if (target === 'computer') enterComputer(null);
    else enterComputer(target);
  },
  onMoodChange: (mood) => syncMoodUI(mood, true),
  onLightChange: (st) => syncLightUI(st),
  onEasterEgg: (egg) => {
    if (egg.type === 'macbook') {
      if (toolboxEl) toolboxEl.hidden = !egg.open;
      say(egg.open ? '💻 已拉出 MacBook Pro · 查看我的 AI 工具箱' : '💻 已将 MacBook Pro 推回增高架');
      return;
    }
    if (egg.message) say(egg.message);
  },
});
if (!scene) document.body.classList.add('no-webgl');
