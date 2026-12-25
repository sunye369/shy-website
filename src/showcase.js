import './showcase.css';
import { PROFILE } from './data/profile.js';
import cat from './shots/catpal.png';
import shop from './shots/shop.png';
import order from './shots/order.png';
import office from './shots/office.png';
import meeting from './shots/meeting.png';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const tryDemo = c => {
  const route = {catpal:'catpal','ecom-after-sales':'ecommerce','enterprise-office':'office'}[c.id];
  return `<a class="try-demo" href="/demo/${route}" aria-label="在线体验${esc(c.name)}">在线体验　↗</a>`;
};
const cases = [
  {
    id: 'catpal',
    name: 'CatPal',
    type: '桌面 AI 助手',
    windowTitle: 'CatPal · 本地桌面工作区与记忆管理',
    image: cat,
    intro: '让助手记住偏好、整理本地文件。断线后，怎么确认一份文件只写了一次？',
    shots: [[cat, '桌面端 · 隔离测试环境']],
    flow: ['在桌面端发起文件任务', '核对工作区权限', '写入文件并记录结果', '重连后核对文件和回执'],
    example: [
      '请把这份笔记保存到工作区。',
      '如果写入完成后连接中断，用户可能会再次发送同一条请求。',
      '重连后找回这一轮的结果。验收时检查磁盘上的文件，确认内容没有重复追加。',
    ],
    focus: '任务重连与文件权限',
    result: 'Windows 桌面端验收',
  },
  {
    id: 'ecom-after-sales',
    name: '店小蜜',
    type: '电商售后 Agent',
    windowTitle: '店小蜜 · 售后服务中心与订单确认卡',
    image: shop,
    intro: '把查物流、改地址和退款放进同一段对话。确认前改了主意，旧地址还能生效吗？',
    shots: [
      [shop, '售后首页'],
      [order, '多订单选择'],
    ],
    flow: ['选择订单并核对归属', '按发货状态分流', '未发货时核对新旧地址', '确认后写入新地址'],
    example: [
      '地址写错了，改成测试路 21 号。',
      '原来用户说“写错了”时，助手可能回复客服工作时间，买家也不知道旧卡片是否还有效。',
      '现在保留订单号，用更正后的地址生成新确认卡。旧卡失效，取消则不修改原订单。在途订单需要人工核实改派。',
    ],
    focus: '改址前的二次确认',
    result: '101 项回归测试通过',
    compare: [
      'Gorgias AI Agent',
      'https://docs.gorgias.com/en-US/create-an-action-for-ai-agent-567325',
      '商家可以给改址等操作配置执行条件。店小蜜先把条件写进后端，方便复现未发货、在途和已签收三种情况。下一步可以让客服直接查看订单命中了哪条规则。',
    ],
  },
  {
    id: 'enterprise-office',
    name: '星辰办公',
    type: '企业知识与办公 Agent',
    windowTitle: '星辰办公 · 制度检索、会议预订与角色审批',
    image: office,
    intro: '从查制度到订会议室、提交审批。输反了开会时间，员工只需改错的那一项。',
    shots: [
      [office, '员工首页'],
      [meeting, '会议预订草稿'],
    ],
    flow: ['提取日期、会议室与主题', '校验起止时间', '员工核对草稿', '确认后检查冲突并预订'],
    example: [
      '改成 14:00 到 15:00，其他不变。',
      '旧版在提交时才发现时间写反了。员工改正时间后，还得再说一遍会议室和主题。',
      '现在生成草稿前先校验时间，保留会议室、日期和主题。员工补充时间即可继续，提交时再检查时段是否可用。',
    ],
    focus: '预订出错后如何继续',
    result: '103 项回归测试通过',
    compare: [
      'Microsoft Employee Self-Service',
      'https://learn.microsoft.com/en-us/microsoft-365/copilot/employee-self-service/rai-faq',
      '企业可按组织配置接入知识源和办事系统。星辰办公先用模拟身份验证权限边界，例如询问同事工资时拒绝展示金额。接入真实组织前还需要企业身份认证。',
    ],
  },
].map((item) => ({ ...PROFILE.projects.find((p) => p.id === item.id), ...item }));

const lanwan = PROFILE.projects.find((p) => p.id === 'lanwan-patrol');
const weilan = PROFILE.experiences.find((e) => e.company === '蔚蓝彼岸');

const themeMeta = document.querySelector('#theme-color-meta');
if (themeMeta) themeMeta.setAttribute('content', '#f7f7f5');
document.documentElement.style.backgroundColor = '#f7f7f5';

const brand = `<a class="brand" href="#/" aria-label="shy 作品集首页">
  <span class="brand__mark" aria-hidden="true">
    <svg viewBox="0 0 40 40" width="22"><path fill="currentColor" d="M20 0Q21 19 40 20Q21 21 20 40Q19 21 0 20Q19 19 20 0"/></svg>
  </span>
  <span class="brand__name">shy</span>
  <span class="brand__role">AI Product Portfolio</span>
</a>`;

const roomPill = `<a class="room-pill" href="?room">
  <span class="room-pill__dot" aria-hidden="true"></span>
  <span>探索 3D 房间</span>
  <i aria-hidden="true">↗</i>
</a>`;

const contactBtn = '<button type="button" class="contact-cta" data-contact>联系我</button>';

function buildHeader(isHome) {
  const navLinks = isHome
    ? `<button type="button" class="nav-link" data-scroll-to="projects-section">精选案例</button>
       <button type="button" class="nav-link" data-scroll-to="spatial-section">3D 与方法论</button>`
    : `<a class="nav-link" href="#/">← 全部项目</a>`;
  return `<header class="topbar"><div class="topbar__in">${brand}<nav>${navLinks}${roomPill}${contactBtn}</nav></div></header>`;
}

const footer = `<footer>
  <div class="footer__left">
    <strong>shy</strong>
    <span>AI 产品经理 · Agent 应用方向</span>
  </div>
  <div class="footer__actions">
    <a class="footer__room" href="?room">进入 3D 交互卧室与电脑工作台 ↗</a>
    <button type="button" data-contact>联系邮箱</button>
  </div>
</footer>`;

const contactDialog = `<dialog class="contact-dialog" id="contact-dialog">
  <div class="dialog__head">
    <div>
      <h2>联系 shy</h2>
      <p>欢迎交流 AI 产品实习机会与 Agent 项目体验。</p>
    </div>
    <form method="dialog"><button class="dialog__close" aria-label="关闭">×</button></form>
  </div>
  <div class="mail-list">
    ${PROFILE.contact.emails
      .map(
        (e) => `<div class="mail-item">
          <div class="mail-item__info">
            <small>${esc(e.label)}</small>
            <b>${esc(e.address)}</b>
          </div>
          <div class="mail-item__btns">
            <button type="button" class="mail-btn" data-copy-mail="${esc(e.address)}">复制</button>
            <a class="mail-btn mail-btn--primary" href="mailto:${esc(e.address)}">发邮件 ↗</a>
          </div>
        </div>`
      )
      .join('')}
  </div>
</dialog>`;

function roomPortalCard() {
  return `<a class="room-card" href="?room" aria-label="推门进入 3D 交互卧室与 macOS 电脑桌面">
    <div class="room-card__sky" aria-hidden="true">
      <div class="room-card__window">
        <span></span><span></span>
      </div>
      <div class="room-card__desk">
        <div class="room-card__monitor">
          <i></i><i></i><i></i>
        </div>
        <div class="room-card__stand"></div>
        <div class="room-card__lamp"></div>
      </div>
    </div>
    <div class="room-card__body">
      <div class="room-card__eyebrow">
        <span class="room-card__live">INTERACTIVE 3D SPACE</span>
        <em>Three.js · Web Audio</em>
      </div>
      <h2>推门进入我的 3D 卧室工作台</h2>
      <p>实时昼夜天色、可拉动物理窗帘、环境声与黑胶播放器，点击书桌显示器即可进入 macOS 液态玻璃电脑系统。</p>
      <div class="room-card__cta">
        <span>进入 3D 房间体验</span>
        <i aria-hidden="true">→</i>
      </div>
    </div>
  </a>`;
}

function gallery() {
  return `<section class="hero">
      <div class="hero__copy">
        <span class="status">正在寻找 AI 产品经理实习</span>
        <h1>你好，我是 <em>shy</em>。<br /><span>我做能办事、也能验收的&nbsp;AI&nbsp;助手。</span></h1>
        <p>关注带工具执行的 Agent 产品设计 —— 从整理本地文件、修改售后订单到预订会议室，把权限边界、确认卡片与断线恢复做成可复跑的闭环。</p>
        <div class="hero__stats" aria-label="作品概览">
          <div><b>03</b><span>可运行 Agent 案例</span></div>
          <div><b>204 项</b><span>业务回归用例通过</span></div>
          <div><b>3D + 游戏</b><span>WebGL / Unity / UE5 原型</span></div>
        </div>
      </div>
      ${roomPortalCard()}
    </section>

    <div class="sec-head" id="projects-section">
      <div class="sec-head__title">
        <span class="mono-tag">SELECTED CASE STUDIES</span>
        <h2>精选 Agent 产品案例</h2>
      </div>
      <span class="sec-head__count">01 — 03 · 选择在线体验，或阅读完整案例</span>
    </div>

    <section class="showcase-list">
      ${cases
        .map(
          (c, i) => `<article class="feature-card">
            <div class="feature-card__info">
              <div class="feature-card__top">
                <span class="mono-index">0${i + 1} / ${esc(c.type)}</span>
                <span class="feature-card__period">${esc(c.period)}</span>
              </div>
              <h3><a href="#/${c.id}">${esc(c.name)}</a></h3>
              <p class="feature-card__hook">${esc(c.intro)}</p>

              <div class="feature-card__focus">
                <small>核心设计切入点</small>
                <strong>${esc(c.focus)}</strong>
              </div>

              <div class="tags">${c.stack.map((t) => `<span>${esc(t)}</span>`).join('')}</div>

              <div class="feature-card__foot">
                <div><em class="verified-badge">${esc(c.result)}</em></div>
                <div class="feature-card__actions">
                  ${tryDemo(c)}
                  <a class="feature-card__link" href="#/${c.id}">阅读完整案例 <span>→</span></a>
                </div>
              </div>
            </div>

            <a class="feature-card__stage stage-tone-${i}" href="#/${c.id}" aria-label="查看 ${esc(c.name)} 完整案例">
              <div class="window-frame">
                <div class="window-frame__bar">
                  <div class="window-dots" aria-hidden="true"><i></i><i></i><i></i></div>
                  <span>${esc(c.windowTitle)}</span>
                  <em>${c.shots.length > 1 ? `${c.shots.length} 张界面` : '桌面实拍'}</em>
                </div>
                <div class="window-frame__screen">
                  <img src="${c.image}" alt="${esc(c.name)} 界面预览" />
                </div>
              </div>
            </a>
          </article>`
        )
        .join('')}
    </section>

    <div class="sec-head" id="spatial-section">
      <div class="sec-head__title">
        <span class="mono-tag">3D PROTOTYPES &amp; METHODOLOGY</span>
        <h2>空间交互原型与产品方法</h2>
      </div>
      <span class="sec-head__count">从业务状态机到三维交互引导</span>
    </div>

    <section class="bento-strip">
      <div class="proto-grid">
        <a class="proto-card proto-card--highlight" href="?room">
          <div class="proto-card__meta"><span>Three.js · Bento OS</span><em>在线可玩 ↗</em></div>
          <h3>3D 卧室与液态玻璃电脑桌面</h3>
          <p>支持 360° 环绕观察、真实时间昼夜光影推断、家具微交互与内置 macOS 风格作品集系统，收录全部 4 个案例与产品手记。</p>
        </a>
        ${
          lanwan
            ? `<a class="proto-card" href="?room">
                <div class="proto-card__meta"><span>${esc(lanwan.category)} · ${esc(lanwan.period)}</span><em>电脑桌面内查看 ↗</em></div>
                <h3>${esc(lanwan.title)}</h3>
                <p>${esc(lanwan.subtitle)}</p>
              </a>`
            : ''
        }
        ${
          weilan
            ? `<a class="proto-card" href="?room">
                <div class="proto-card__meta"><span>Unreal Engine 5 · ${esc(weilan.period)}</span><em>电脑桌面内查看 ↗</em></div>
                <h3>蔚蓝彼岸 — ${esc(weilan.title)}</h3>
                <p>${esc(weilan.summary)}</p>
              </a>`
            : ''
        }
      </div>

      <div class="method-bar">
        ${PROFILE.capabilities
          .slice(0, 3)
          .map(
            (cap, idx) => `<div class="method-item">
              <span class="mono-index">METHOD 0${idx + 1}</span>
              <h4>${esc(cap.title)}</h4>
              <p>${esc(cap.summary)}</p>
            </div>`
          )
          .join('')}
      </div>
    </section>`;
}

function detail(c, i) {
  const d = c.detail;
  const next = cases[(i + 1) % cases.length];
  return `<article class="case-article">
    <div class="case-topbar">
      <a class="back" href="#/">← 返回全部项目</a>
      <div class="case-switcher" role="navigation" aria-label="快速切换案例">
        ${cases
          .map(
            (item, idx) =>
              `<a class="case-switcher__item ${idx === i ? 'is-active' : ''}" href="#/${item.id}">0${idx + 1} ${esc(item.name)}</a>`
          )
          .join('')}
      </div>
    </div>

    <header class="case-hero">
      <div class="case-hero__text">
        <span class="mono-index">CASE 0${i + 1}　/　${esc(c.type)}　·　${esc(c.period)}</span>
        <h1>${esc(c.name)}</h1>
        <p class="case-hero__lead">${esc(d.background)}</p>
        <div class="case-hero__actions">${tryDemo(c)}</div>

        <div class="case-kpis">
          ${c.metrics
            .map(
              (m) => `<div class="case-kpi">
                <b>${esc(m.value)}</b>
                <span>${esc(m.label)}</span>
              </div>`
            )
            .join('')}
        </div>

        <div class="tags">${c.stack.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      </div>

      <figure class="shot-figure">
        <button type="button" class="frame stage-tone-${i}" data-zoom aria-label="放大界面截图">
          <div class="window-frame">
            <div class="window-frame__bar">
              <div class="window-dots" aria-hidden="true"><i></i><i></i><i></i></div>
              <span id="shot-window-label">${esc(c.name)} · ${esc(c.shots[0][1])}</span>
              <em>点击放大 ↗</em>
            </div>
            <div class="window-frame__screen">
              <img src="${c.shots[0][0]}" alt="${esc(c.name)} · ${esc(c.shots[0][1])}" />
            </div>
          </div>
        </button>
        <figcaption>
          <div class="shot-tabs" role="tablist" aria-label="界面截图切换">
            ${c.shots
              .map(
                (s, j) =>
                  `<button type="button" class="shot-tab" data-shot="${j}" aria-pressed="${j === 0}">${esc(s[1])}</button>`
              )
              .join('')}
          </div>
          <button type="button" class="zoom-trigger" data-zoom>全屏查看高清图 ↗</button>
        </figcaption>
      </figure>
    </header>

    <div class="case-body">
      <aside class="case-toc" aria-label="案例章节导览">
        <div class="case-toc__box">
          <span class="mono-tag">CONTENTS</span>
          <button type="button" data-scroll-to="sec-role">01　我的工作</button>
          <button type="button" data-scroll-to="sec-flow">02　任务流程</button>
          <button type="button" data-scroll-to="sec-focus">03　${esc(c.focus)}</button>
          <button type="button" data-scroll-to="sec-result">04　验证结果</button>
          ${c.compare ? `<button type="button" data-scroll-to="sec-compare">05　竞品对照</button>` : ''}
          <button type="button" data-scroll-to="sec-deep">${c.compare ? '06' : '05'}　架构与完整流程</button>
          <div class="case-toc__room">
            <a href="?room">在 3D 房间电脑内浏览 ↗</a>
          </div>
        </div>
      </aside>

      <div class="case-content">
        <section class="case-sec" id="sec-role">
          <div class="case-sec__head">
            <span class="mono-index">01 / MY ROLE</span>
            <h2>我的工作</h2>
          </div>
          <p class="case-sec__lead">${esc(d.role)}</p>
        </section>

        <section class="case-sec" id="sec-flow">
          <div class="case-sec__head">
            <span class="mono-index">02 / TASK WORKFLOW</span>
            <h2>任务流程</h2>
          </div>
          <ol class="flow-list">
            ${c.flow.map((t) => `<li><span>${esc(t)}</span></li>`).join('')}
          </ol>
        </section>

        <section class="case-sec" id="sec-focus">
          <div class="case-sec__head">
            <span class="mono-index">03 / KEY ITERATION</span>
            <h2>${esc(c.focus)}</h2>
          </div>

          <div class="dialogue-box">
            <div class="dialogue-prompt">
              <span class="dialogue-prompt__tag">用户真实输入场景</span>
              <blockquote>“${esc(c.example[0])}”</blockquote>
            </div>

            <div class="compare-grid">
              <div class="compare-card compare-card--before">
                <span class="compare-card__badge">迭代前 / 异常痛点</span>
                <p>${esc(c.example[1])}</p>
              </div>
              <div class="compare-card compare-card--after">
                <span class="compare-card__badge">迭代后 / 状态闭环</span>
                <p>${esc(c.example[2])}</p>
              </div>
            </div>
          </div>
        </section>

        <section class="case-sec" id="sec-result">
          <div class="case-sec__head">
            <span class="mono-index">04 / VERIFICATION</span>
            <h2>验证结果</h2>
          </div>
          <b class="result-pill">${esc(c.result)}</b>
          ${
            i
              ? `<p class="result-note">四个固定模拟场景中，直接完成的任务从 2 项增加到 4 项。复测使用离线规则和演示数据，未统计真实用户成功率。</p>`
              : ''
          }
          <div class="result-list">
            ${d.results.map((r) => `<div class="result-item"><p>${esc(r)}</p></div>`).join('')}
          </div>
        </section>

        ${
          c.compare
            ? `<section class="case-sec" id="sec-compare">
                <div class="case-sec__head">
                  <span class="mono-index">05 / BENCHMARK</span>
                  <h2>竞品对照</h2>
                </div>
                <div class="benchmark-card">
                  <a class="source" href="${esc(c.compare[1])}" target="_blank" rel="noopener noreferrer">${esc(c.compare[0])} ↗</a>
                  <p>${esc(c.compare[2])}</p>
                </div>
              </section>`
            : ''
        }

        <section class="case-sec" id="sec-deep">
          <div class="case-sec__head">
            <span class="mono-index">${c.compare ? '06' : '05'} / ARCHITECTURE &amp; WALKTHROUGH</span>
            <h2>架构取舍与操作走查</h2>
          </div>
          <div class="details-stack">
            ${[
              ['产品架构与取舍', d.architecture, true],
              ['完整操作流程', d.walkthrough, false],
            ]
              .map(
                ([title, rows, openDefault]) =>
                  `<details class="case-details" ${openDefault ? 'open' : ''}><summary><span>${esc(title)}</span><i aria-hidden="true"></i></summary><div class="details__body">${rows
                    .map((t) => `<p>${esc(t)}</p>`)
                    .join('')}</div></details>`
              )
              .join('')}
          </div>
        </section>

        <nav class="case-nav" aria-label="项目切换">
          <a class="case-nav__all" href="#/">← 返回全部项目</a>
          <a class="case-nav__next" href="#/${next.id}">
            <small>下一个项目</small>
            <strong>${esc(next.name)} · ${esc(next.type)} →</strong>
          </a>
        </nav>
      </div>
    </div>
  </article>`;
}

function render() {
  const hash = location.hash;
  const i = cases.findIndex((c) => '#/' + c.id === hash);
  const c = cases[i];
  let shotIdx = 0;

  document.title = c ? `${c.name} · shy` : 'shy · AI 产品作品集';
  document.body.innerHTML = `
    ${buildHeader(!c)}
    <main class="showcase-main">${c ? detail(c, i) : gallery()}</main>
    ${footer}
    ${contactDialog}
    <dialog class="zoom" id="zoom-dialog">
      <div class="zoom__bar">
        <span class="zoom__caption" id="zoom-caption"></span>
        <form method="dialog"><button class="zoom__close" aria-label="关闭大图">×</button></form>
      </div>
      <div class="zoom__stage"><img id="zoom-img" alt="项目界面大图" /></div>
      ${
        c && c.shots.length > 1
          ? `<div class="zoom__tabs">${c.shots
              .map(
                (s, j) =>
                  `<button type="button" class="shot-tab" data-zoom-shot="${j}" aria-pressed="${j === 0}">${esc(s[1])}</button>`
              )
              .join('')}</div>`
          : ''
      }
    </dialog>`;

  const contactModal = document.querySelector('#contact-dialog');
  const zoomModal = document.querySelector('#zoom-dialog');
  const frameImg = document.querySelector('.frame img');
  const shotWindowLabel = document.querySelector('#shot-window-label');
  const zoomImg = document.querySelector('#zoom-img');
  const zoomCap = document.querySelector('#zoom-caption');

  function setShot(nextIdx) {
    if (!c) return;
    shotIdx = nextIdx;
    const [src, label] = c.shots[shotIdx];
    const altText = `${c.name} · ${label}`;
    if (frameImg) {
      frameImg.src = src;
      frameImg.alt = altText;
    }
    if (shotWindowLabel) shotWindowLabel.textContent = altText;
    if (zoomImg && zoomModal?.open) {
      zoomImg.src = src;
      zoomImg.alt = altText;
    }
    if (zoomCap) zoomCap.textContent = altText;
    document.querySelectorAll('[data-shot]').forEach((b) => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.shot) === shotIdx));
    });
    document.querySelectorAll('[data-zoom-shot]').forEach((b) => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.zoomShot) === shotIdx));
    });
  }

  document.querySelectorAll('[data-scroll-to]').forEach((btn) => {
    btn.onclick = () => {
      const target = document.getElementById(btn.dataset.scrollTo);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  });

  document.querySelectorAll('[data-contact]').forEach((el) => {
    el.onclick = () => contactModal?.showModal();
  });

  document.querySelectorAll('[data-copy-mail]').forEach((btn) => {
    btn.onclick = () => {
      const addr = btn.dataset.copyMail;
      navigator.clipboard?.writeText(addr).then(() => {
        const orig = btn.textContent;
        btn.textContent = '已复制 ✓';
        btn.classList.add('is-copied');
        setTimeout(() => {
          btn.textContent = orig;
          btn.classList.remove('is-copied');
        }, 1800);
      });
    };
  });

  document.querySelectorAll('[data-shot]').forEach((el) => {
    el.onclick = () => setShot(Number(el.dataset.shot));
  });

  document.querySelectorAll('[data-zoom-shot]').forEach((el) => {
    el.onclick = () => setShot(Number(el.dataset.zoomShot));
  });

  document.querySelectorAll('[data-zoom]').forEach((el) => {
    el.onclick = () => {
      if (!c || !zoomModal) return;
      const [src, label] = c.shots[shotIdx];
      zoomImg.src = src;
      zoomImg.alt = `${c.name} · ${label}`;
      if (zoomCap) zoomCap.textContent = `${c.name} · ${label}`;
      zoomModal.showModal();
    };
  });

  document.querySelectorAll('dialog').forEach((el) => {
    el.onclick = (e) => {
      if (e.target === el) el.close();
    };
  });

  window.scrollTo({ top: 0, behavior: 'instant' });
}

window.addEventListener('hashchange', render);
render();
