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
const hasContact = Boolean(contact.emails.length || contact.wechat || contact.socials.length);
const ORDER = Object.keys(APPS).filter((id) => id !== 'contact' || hasContact);

// ---------- 外部主屏（方案 A：默认收起的极简灵动胶囊 + 一键返回作品集首页，把大视野留给 3D 卧室） ----------
$('#home').innerHTML = `
  <div class="home__toprow">
    <a class="home__back glass" href="./" title="返回图文作品集首页">← 作品集</a>
    <div class="homedate" id="homedate">${formatDateTime().dateStr}</div>
  </div>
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
        <a class="widget__link" href="./">图文作品集 ↗</a>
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

// ---------- 电脑内 macOS 极简 Bento 工作台 + 底部悬浮 Dock ----------
const osStatusEl = $('#os-status');
if (osStatusEl) osStatusEl.innerHTML = `<i></i>${esc(identity.status)}`;

$('#os-home').innerHTML = `
  <div class="bento">
    <article class="bento-card bento-card--profile">
      <div class="bento-profile__head">
        <div class="avatar avatar--os">${esc(identity.name[0])}</div>
        <div>
          <h3>${esc(identity.name)}</h3>
          <p>${esc(identity.role)}</p>
        </div>
      </div>
      <h2>${esc(identity.headline)}</h2>
      <p class="bento-profile__sub">${esc(identity.subheadline)}</p>
      <div class="bento-metrics">
        ${identity.metrics.map((m) => `<div><b>${esc(m.value)}</b><span>${esc(m.label)}</span></div>`).join('')}
      </div>
      <div class="bento-profile__foot">
        <button class="bento-cta" type="button" data-open-app="about">关于我 <span>→</span></button>
        <button class="bento-ghost" type="button" data-open-app="experience">实践记录</button>
        <a class="bento-ghost" href="./">精选项目 ↗</a>
      </div>
    </article>

    <div class="bento-right">
      <article class="bento-card bento-card--projects">
        <div class="bento-head">
          <span>代表作品集</span>
          <button type="button" data-open-app="projects">查看全部 ${projects.length} 个主案例 →</button>
        </div>
        <div class="bento-proj-list">
          ${projects
            .map(
              (p, i) => `
              <button class="bento-proj" type="button" data-open-project="${i}">
                <span class="bento-proj__dot" style="background:${accents[i % 3]}"></span>
                <span class="bento-proj__info">
                  <b>${esc(p.title.split('—')[0].trim())}</b>
                  <small>${esc(p.category)} · ${esc(p.metrics[0]?.value || '')}</small>
                </span>
                <span class="bento-proj__arr">›</span>
              </button>`
            )
            .join('')}
        </div>
      </article>

      <div class="bento-mini-row">
        <article class="bento-card bento-card--mini">
          <div class="bento-head">
            <span>核心能力</span>
            <button type="button" data-open-app="capabilities">展开 →</button>
          </div>
          <div class="bento-caps">
            ${capabilities
              .slice(0, 3)
              .map((c, i) => `<button type="button" class="bento-cap" data-open-app="capabilities"><i style="background:${capColors[i % 4]}"></i><span>${esc(c.title)}</span></button>`)
              .join('')}
          </div>
        </article>

        <article class="bento-card bento-card--mini">
          <div class="bento-head">
            <span>产品手记</span>
            <button type="button" data-open-app="notes">全部 →</button>
          </div>
          <div class="bento-notes">
            ${articles
              .map((a, i) => `<button type="button" class="bento-note" data-open-article="${i}"><b>${esc(a.title)}</b><small>${esc(a.tag)} · ${esc(a.readTime)}</small></button>`)
              .join('')}
          </div>
        </article>
      </div>
    </div>
  </div>`;

const osDockEl = $('#os-dock');
if (osDockEl) {
  osDockEl.innerHTML = ORDER.map(
    (id) => `
      <button class="os-dock__item" type="button" data-open-app="${id}" aria-label="${esc(APPS[id].title)}">
        <span class="os-dock__icon">${icon(id)}</span>
        <span class="os-dock__tip">${esc(APPS[id].title)}</span>
        <i class="os-dock__dot"></i>
      </button>`
  ).join('');
}

const dockItems = [
  ...(contact.emails.length
    ? [
        contact.emails.length === 1
          ? { k: 'mail', label: contact.emails[0].label || '邮件', href: `mailto:${contact.emails[0].address}` }
          : { k: 'mail', label: '联系我', openApp: 'contact' },
      ]
    : []),
  ...contact.socials.map((s) => ({
    k: s.label.toLowerCase().includes('github') ? 'github' : s.label.includes('即刻') ? 'jike' : 'linkedin',
    label: s.label,
    href: s.url,
  })),
];
const dockEl = $('#dock');
dockEl.hidden = dockItems.length === 0;
dockEl.innerHTML = dockItems
  .map((d) =>
    d.openApp
      ? `<button class="dockicon" type="button" data-enter-app="${esc(d.openApp)}" aria-label="${esc(d.label)}">${icon(d.k)}<span>${esc(d.label)}</span></button>`
      : `<a class="dockicon" href="${esc(d.href)}" ${d.href.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''} aria-label="${esc(d.label)}">${icon(d.k)}<span>${esc(d.label)}</span></a>`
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
const paragraphs = (items) => items.map((item) => `<p class="body">${esc(item)}</p>`).join('');

function relatedProjects(ids) {
  const buttons = ids.map((id) => {
    const index = projects.findIndex((project) => project.id === id);
    if (index < 0) return '';
    return `<button class="btn" type="button" data-open-project="${index}">${esc(projects[index].title.split('—')[0].trim())} →</button>`;
  }).join('');
  return wrap(card('相关案例', `<div class="btns">${buttons}</div>`));
}

function aboutPage() {
  return [
    wrap(
      `<div class="hero-card"><div class="avatar big">${esc(identity.name[0])}</div><h2>${esc(identity.name)}</h2><p class="hero-card__role">${esc(identity.role)}</p><span class="pill"><i></i>${esc(identity.status)}</span></div>`
    ),
    wrap(
      `<div class="card card--hero"><h3 class="card__headline">${esc(identity.headline)}</h3><p class="body">${esc(identity.subheadline)}</p></div>`
    ),
    wrap(kpiRow(identity.metrics)),
    ...identity.introduction.map(({ title, content }) => wrap(card(title, `<p>${esc(content)}</p>`))),
    wrap(
      card(
        '快速浏览',
        `<div class="btns"><button class="btn btn--primary" type="button" data-open-app="projects">查看作品集</button><button class="btn" type="button" data-open-app="experience">查看实践记录</button></div>`
      )
    ),
  ];
}

function caseSections(detail) {
  return [
    wrap(card('场景', `<p>${esc(detail.background)}</p>`)),
    wrap(card('我的角色', `<p>${esc(detail.role)}</p>`)),
    ...(detail.walkthrough?.length ? [wrap(card('体验流程', ul(detail.walkthrough)))] : []),
    wrap(card('方案与取舍', ul(detail.architecture))),
    wrap(card('一次具体迭代', `<p>${esc(detail.iteration)}</p>`)),
    wrap(card('验证结果', ul(detail.results))),
  ];
}

function projectDetail(p) {
  const demoRoute = { catpal: 'catpal', 'ecom-after-sales': 'ecommerce', 'enterprise-office': 'office' }[p.id];
  return [
    wrap(
      `<div class="card card--hero"><span class="eyebrow">${esc(p.category)} · ${esc(p.period)}</span><h3 class="card__headline">${esc(p.title)}</h3><p class="lead">${esc(p.subtitle)}</p>${kpiRow(p.metrics)}${demoRoute ? `<div class="btns"><a class="btn btn--primary" href="/demo/${demoRoute}">在线体验 ↗</a><a class="btn" href="/#/${esc(p.id)}">查看图文案例 →</a></div>` : ''}</div>`
    ),

    ...caseSections(p.detail),
    wrap(card('技术栈与模块', chips(p.stack))),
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
    wrap(card('方法论概览', `<p>从任务拆解、权限边界、异常验收到原型走查，每项都有做过的项目和复查方法。</p>`)),
    list(
      capabilities,
      (c, i) =>
        `<span class="ico" style="background:${capColors[i % 4]}">${i + 1}</span><span class="lrow__t"><b>${esc(c.title)}</b><small>${esc(c.summary)}</small></span>`,
      (c) =>
        push(c.title, [
          wrap(
            `<div class="card card--hero"><span class="eyebrow">${esc(c.tag)}</span><h3 class="card__headline">${esc(c.title)}</h3><p class="lead">${esc(c.summary)}</p></div>`
          ),
          wrap(card('具体做法', ul(c.highlights))),
          ...(c.check ? [wrap(card('怎么验收', `<p>${esc(c.check)}</p>`))] : []),
          wrap(card('方法与工具', chips(c.tools))),
          ...(c.projectIds?.length ? [relatedProjects(c.projectIds)] : []),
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
          wrap(
            `<div class="card card--hero"><span class="eyebrow">${esc(e.period)}</span><h3 class="card__headline">${esc(e.title)}</h3><p class="lead">${esc(e.summary)}</p></div>`
          ),
          ...(e.detail ? caseSections(e.detail) : e.highlights?.length ? [wrap(card('走查与验收', ul(e.highlights)))] : []),
          wrap(card('相关标签', chips(e.tags))),
          ...(e.projectIds?.length ? [relatedProjects(e.projectIds)] : []),
        ])
    ),
  ];
}

function openArticle(a) {
  push(a.title, [
    wrap(
      `<article class="card card--article"><span class="eyebrow">${esc(a.tag)} · ${esc(a.readTime)}</span><h2 class="art-title">${esc(a.title)}</h2><p class="lead">${esc(a.excerpt)}</p><div class="art-body">${paragraphs(a.content)}</div></article>`
    ),
    ...(a.projectIds?.length ? [relatedProjects(a.projectIds)] : []),
  ]);
}

function notesPage() {
  return [
    list(
      articles,
      (a) => `<span class="lrow__t"><b>${esc(a.title)}</b><small>${esc(a.excerpt)}</small></span>`,
      openArticle
    ),
  ];
}

function contactPage() {
  const g = h('<div class="stack"></div>');
  const wechat = esc(contact.wechat);
  g.innerHTML = `
    <div class="card"><h4>当前状态</h4><p>${esc(contact.availability)}</p></div>
    ${contact.emails.map(({ label, address }) => `
      <div class="card">
        <h3>${esc(label)}</h3>
        <p>${esc(address)}</p>
        <div class="btns">
          <a class="btn btn--primary" href="mailto:${esc(address)}" aria-label="写邮件到${esc(label)}">写邮件</a>
          <button class="btn" type="button" data-copy="${esc(address)}" aria-label="复制${esc(label)}地址">复制邮箱</button>
        </div>
      </div>`).join('')}
    ${wechat ? `<div class="card"><div class="kv"><span>微信</span><em>${wechat}</em></div><div class="btns"><button class="btn" type="button" data-copy="${wechat}">复制微信</button></div></div>` : ''}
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

function makePage(title, nodes, sub = '') {
  const listNodes = [].concat(nodes);
  const firstHasHero = listNodes[0]?.querySelector?.('.hero-card, .card--hero, .card--article');
  const headHtml = firstHasHero
    ? ''
    : `<div class="page-head-card"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`;
  const p = h(`<div class="page"><div class="page__scroll">${headHtml}<div class="page__c"></div></div></div>`);
  const c = $('.page__c', p);
  listNodes.forEach((n) => c.append(n));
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
  const titleEl = $('.nav__title', appEl);
  if (titleEl) {
    titleEl.textContent = top._title;
    titleEl.style.opacity = y > 24 || stack.length > 1 ? 1 : 0.72;
  }
  const backSpan = $('.nav__back span', appEl);
  if (backSpan) backSpan.textContent = stack.length > 1 ? stack[stack.length - 2]._title : '桌面';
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

function syncOsDock() {
  document.querySelectorAll('.os-dock__item').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.openApp === currentApp);
  });
}

function openAppInComputer(id, animate = true) {
  if (!APPS[id]) return;
  if (animate) scene?.playSfx?.('ui');
  const wasOpen = Boolean(currentApp);
  currentApp = id;
  const app = APPS[id];
  appEl.innerHTML = `<div class="app__window">
    <div class="nav">
      <div class="nav__left">
        <div class="mac-lights" aria-label="窗口控制">
          <button class="mac-dot mac-dot--close" type="button" data-close-window title="返回 Bento 桌面"></button>
          <span class="mac-dot mac-dot--min"></span>
          <span class="mac-dot mac-dot--max"></span>
        </div>
        <button class="nav__back" type="button" aria-label="返回">‹ <span>桌面</span></button>
      </div>
      <b class="nav__title">${esc(app.title)}</b>
      <button class="nav__desk" type="button" data-close-window>桌面</button>
    </div>
    <div class="app__body">
      <aside class="app__sidebar" aria-label="栏目导航">
        ${ORDER.map(
          (oid) => `
          <button class="side-item ${oid === id ? 'is-active' : ''}" type="button" data-open-app="${oid}">
            <span class="side-item__ico">${icon(oid)}</span>
            <span class="side-item__txt">${esc(APPS[oid].title)}</span>
          </button>`
        ).join('')}
      </aside>
      <div class="pages"></div>
    </div>
  </div>`;
  appEl.hidden = false;
  osHomeEl.classList.add('is-behind');
  stack = [];
  const root = makePage(app.title, app.root(), app.sub);
  $('.pages', appEl).append(root);
  stack.push(root);
  syncNav();
  syncOsDock();
  $('.nav__back', appEl).addEventListener('click', back);
  appEl.querySelectorAll('[data-close-window]').forEach((el) => el.addEventListener('click', closeAppToOsHome));

  if (animate && !wasOpen) {
    appEl.animate(
      [
        { transform: 'translateY(14px) scale(.96)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 280, easing: EASE }
    );
  }
}

function closeAppToOsHome() {
  if (!currentApp) return;
  osHomeEl.classList.remove('is-behind');
  const a = appEl.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: 'translateY(12px) scale(.96)', opacity: 0 },
    ],
    { duration: 220, easing: 'ease-in', fill: 'forwards' }
  );
  a.onfinish = () => {
    appEl.hidden = true;
    appEl.innerHTML = '';
    a.cancel();
    currentApp = null;
    stack = [];
    syncOsDock();
  };
}

function enterComputer(initialAppId = null, customSfx = null) {
  if (inComputer || isTransitioning) {
    if (inComputer && initialAppId) openAppInComputer(initialAppId, true);
    return;
  }
  isTransitioning = true;
  if (customSfx) scene?.playSfx?.(customSfx);
  else scene?.playSfx?.('computer', { enter: true });
  $('#scene-tip').hidden = true;
  document.body.classList.add('in-computer');

  const showOs = () => {
    inComputer = true;
    syncThemeColor();
    isTransitioning = false;
    computerEl.hidden = false;
    if (initialAppId && APPS[initialAppId]) {
      openAppInComputer(initialAppId, false);
    } else {
      appEl.hidden = true;
      osHomeEl.classList.remove('is-behind');
      currentApp = null;
      stack = [];
      syncOsDock();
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
  scene?.playSfx?.('computer', { enter: false });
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
    syncThemeColor();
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

const musicPlayerEl = $('#music-player');
const musicToggleBtn = $('#music-toggle-btn');
let isSeekingProgress = false;

function formatSec(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const s = Math.floor(sec);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function syncMusicProgress() {
  if (!musicPlayerEl || musicPlayerEl.hidden || isSeekingProgress || !scene?.music?.getProgress) return;
  const { current, duration, ratio } = scene.music.getProgress();
  const bar = $('#mp-progress', musicPlayerEl);
  const curEl = $('#mp-cur', musicPlayerEl);
  const durEl = $('#mp-dur', musicPlayerEl);
  if (bar) bar.value = String(Math.round(ratio * 1000));
  if (curEl) curEl.textContent = formatSec(current);
  if (durEl) durEl.textContent = formatSec(duration);
}
setInterval(syncMusicProgress, 250);

function renderMusicPlayer(state) {
  if (!musicPlayerEl || !state) return;
  const { playing, currentIdx, volume, track, tracks } = state;
  const prog = scene?.music?.getProgress?.() || { current: 0, duration: 0, ratio: 0 };
  if (musicToggleBtn) {
    musicToggleBtn.classList.toggle('is-active', playing);
    musicToggleBtn.textContent = playing ? '🎵 播放中' : '🎵 音乐';
  }
  musicPlayerEl.innerHTML = `
    <div class="mp__head">
      <div class="mp__disc ${playing ? 'is-spinning' : ''}" aria-hidden="true"><i></i></div>
      <div class="mp__now">
        <b>${esc(track?.title || '卧室音响')}</b>
        <small>${esc(track?.artist || '点击播放音乐')}</small>
      </div>
      <button class="toolbox__close" type="button" id="mp-close" aria-label="收起播放器">✕</button>
    </div>
    <div class="mp__progress-wrap">
      <span class="mp__time" id="mp-cur">${formatSec(prog.current)}</span>
      <input class="mp__progress" id="mp-progress" type="range" min="0" max="1000" step="1" value="${Math.round(prog.ratio * 1000)}" aria-label="播放进度" />
      <span class="mp__time" id="mp-dur">${formatSec(prog.duration)}</span>
    </div>
    <div class="mp__controls">
      <button class="mp__ctl" type="button" id="mp-prev" title="上一首">⏮</button>
      <button class="mp__ctl mp__ctl--play" type="button" id="mp-play" title="${playing ? '暂停' : '播放'}">${playing ? '⏸' : '▶'}</button>
      <button class="mp__ctl" type="button" id="mp-next" title="下一首">⏭</button>
      <input class="mp__vol" id="mp-vol" type="range" min="0" max="1" step="0.05" value="${volume}" aria-label="音乐音量" />
    </div>
    <div class="mp__list">
      ${tracks
        .map(
          (t) => `
          <button type="button" class="mp__track ${t.idx === currentIdx ? 'is-active' : ''}" data-mp-track="${t.idx}">
            <span class="mp__track-name">${esc(t.title)}</span>
            <small>${esc(t.artist)}</small>
          </button>`
        )
        .join('')}
    </div>
    <label class="mp__upload">
      <span>＋ 导入本地音乐（MP3 / WAV / OGG）</span>
      <input type="file" id="mp-file" accept="audio/*" multiple hidden />
    </label>`;
}

function openMusicPlayer(forceState = null) {
  if (!musicPlayerEl || !scene?.music) return;
  closeToolbox();
  const st = forceState || scene.music.getState();
  renderMusicPlayer(st);
  musicPlayerEl.hidden = false;
}

function closeMusicPlayer() {
  if (musicPlayerEl) musicPlayerEl.hidden = true;
}

musicPlayerEl?.addEventListener('change', (e) => {
  if (e.target.id === 'mp-file' && e.target.files?.length && scene?.music) {
    const st = scene.music.addLocalFiles(e.target.files);
    renderMusicPlayer(st);
    say(`🎵 已导入并播放：${st.track?.title || '本地音频'}`);
  }
});

musicPlayerEl?.addEventListener('pointerdown', (e) => {
  if (e.target.id === 'mp-progress') isSeekingProgress = true;
});
musicPlayerEl?.addEventListener('pointerup', (e) => {
  if (e.target.id === 'mp-progress') {
    isSeekingProgress = false;
    scene?.music?.seek?.(Number(e.target.value) / 1000);
    syncMusicProgress();
  }
});
musicPlayerEl?.addEventListener('input', (e) => {
  if (e.target.id === 'mp-vol' && scene?.music) {
    scene.music.setVolume(e.target.value);
  } else if (e.target.id === 'mp-progress' && scene?.music) {
    const ratio = Number(e.target.value) / 1000;
    const { duration } = scene.music.getProgress();
    const curEl = $('#mp-cur', musicPlayerEl);
    if (curEl) curEl.textContent = formatSec(ratio * duration);
  }
});
musicPlayerEl?.addEventListener('change', (e) => {
  if (e.target.id === 'mp-progress' && scene?.music) {
    isSeekingProgress = false;
    scene.music.seek(Number(e.target.value) / 1000);
    syncMusicProgress();
  }
});

// 点击音乐播放器外部任意区域自动收起音乐面板
document.addEventListener(
  'pointerdown',
  (e) => {
    if (musicPlayerEl && !musicPlayerEl.hidden && !e.target.closest('#music-player, #music-toggle-btn')) {
      closeMusicPlayer();
    }
  },
  { passive: true }
);

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (inComputer) back();
    else if (toolboxEl && !toolboxEl.hidden) closeToolbox();
    else if (musicPlayerEl && !musicPlayerEl.hidden) closeMusicPlayer();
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
const MOOD_THEME_COLORS = { morning: '#58a6ff', noon: '#3b9eff', sunset: '#4b4b7c', night: '#101638' };
const mainLightBtn = $('#main-light-btn');
const themeMetaEl = $('#theme-color-meta');

function syncThemeColor() {
  const mood = document.body.dataset.mood || 'sunset';
  const color = inComputer ? '#161822' : MOOD_THEME_COLORS[mood] || '#232033';
  if (themeMetaEl) themeMetaEl.setAttribute('content', color);
  document.documentElement.style.backgroundColor = color;
}

function syncMoodUI(mood, notify = false) {
  document.body.dataset.mood = mood;
  document.querySelectorAll('.mood-btn[data-mood]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.mood === mood);
  });
  syncThemeColor();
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
  if (e.target.closest('#music-toggle-btn')) {
    if (!musicPlayerEl) return;
    if (musicPlayerEl.hidden) openMusicPlayer();
    else closeMusicPlayer();
    return;
  }
  if (e.target.closest('#mp-close')) return closeMusicPlayer();
  if (e.target.closest('#mp-play') && scene?.music) {
    renderMusicPlayer(scene.music.toggle());
    return;
  }
  if (e.target.closest('#mp-prev') && scene?.music) {
    renderMusicPlayer(scene.music.prev());
    return;
  }
  if (e.target.closest('#mp-next') && scene?.music) {
    renderMusicPlayer(scene.music.next());
    return;
  }
  const mpTrack = e.target.closest('[data-mp-track]');
  if (mpTrack && scene?.music) {
    renderMusicPlayer(scene.music.selectTrack(Number(mpTrack.dataset.mpTrack)));
    return;
  }
  const sfxBtn = e.target.closest('#sfx-mute-btn');
  if (sfxBtn) {
    if (!scene?.setMuted) return;
    const nextMuted = !scene.isMuted();
    scene.setMuted(nextMuted);
    sfxBtn.textContent = nextMuted ? '🔇' : '🔊';
    sfxBtn.title = nextMuted ? '音效已静音（点击恢复）' : '切换房间交互音效与窗外微风（点击静音）';
    if (!nextMuted) scene.playSfx?.('ui');
    say(nextMuted ? '🔇 已静音房间交互音效与窗外微风' : '🔊 已开启房间交互音效与窗外微风');
    return;
  }
  const toggleBtn = e.target.closest('#widget-toggle');
  if (toggleBtn) {
    scene?.playSfx?.('ui');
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
  const enterAppBtn = e.target.closest('[data-enter-app]');
  if (enterAppBtn) return enterComputer(enterAppBtn.dataset.enterApp);
  if (e.target.closest('[data-enter-computer]')) return enterComputer(null);
  if (e.target.closest('[data-exit-computer]')) return exitComputer();
  const openProj = e.target.closest('[data-open-project]');
  if (openProj) {
    const p = projects[Number(openProj.dataset.openProject)];
    if (p) {
      openAppInComputer('projects', true);
      push(p.title.split('—')[0].trim(), projectDetail(p));
    }
    return;
  }
  const openArt = e.target.closest('[data-open-article]');
  if (openArt) {
    const a = articles[Number(openArt.dataset.openArticle)];
    if (a) {
      openAppInComputer('notes', true);
      openArticle(a);
    }
    return;
  }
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
    closeMusicPlayer();
    if (target === 'contact') {
      scene?.playSfx?.('coffee');
      if (!hasContact) {
        say('☕ 喝杯热拿铁休息一下（联系方式待补充）');
        return;
      }
      enterComputer('contact', 'coffee');
      return;
    }
    if (target === 'about') {
      enterComputer('about', 'robot');
      return;
    }
    if (target === 'computer') enterComputer(null);
    else enterComputer(target);
  },
  onMoodChange: (mood) => syncMoodUI(mood, true),
  onLightChange: (st) => syncLightUI(st),
  onEasterEgg: (egg) => {
    if (egg.type === 'macbook') {
      if (egg.open) closeMusicPlayer();
      if (toolboxEl) toolboxEl.hidden = !egg.open;
      say(egg.open ? '💻 已拉出 MacBook Pro · 查看我的 AI 工具箱' : '💻 已将 MacBook Pro 推回增高架');
      return;
    }
    if (egg.type === 'music-player') {
      openMusicPlayer(egg.state);
      return;
    }
    if (egg.message) say(egg.message);
  },
});
if (!scene) document.body.classList.add('no-webgl');
