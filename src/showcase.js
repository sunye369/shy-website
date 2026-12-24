import './showcase.css';
import { PROFILE } from './data/profile.js';
import cat from './shots/catpal.png';
import shop from './shots/shop.png';
import order from './shots/order.png';
import office from './shots/office.png';
import meeting from './shots/meeting.png';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const cases = [
  {
    id: 'catpal',
    name: 'CatPal',
    type: '桌面 AI 助手',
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

const themeMeta = document.querySelector('#theme-color-meta');
if (themeMeta) themeMeta.setAttribute('content', '#fafaf8');
document.documentElement.style.backgroundColor = '#fafaf8';

const brand =
  '<a class="brand" href="#/" aria-label="shy 作品集首页"><svg viewBox="0 0 40 40" width="30" aria-hidden="true"><path fill="currentColor" d="M20 0Q21 19 40 20Q21 21 20 40Q19 21 0 20Q19 19 20 0"/></svg>shy</a>';
const room =
  '<a class="room" href="?room"><svg width="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="m12 2 10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10"/></svg><span>探索 3D 房间</span></a>';
const contactBtn = '<button type="button" class="contact-cta" data-contact>联系我</button>';
const mark =
  '<svg class="orbit" viewBox="0 0 260 170" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="2.4" transform="rotate(-23 130 85)"><ellipse cx="130" cy="85" rx="122" ry="39"/><ellipse cx="130" cy="85" rx="87" ry="59"/><ellipse cx="130" cy="85" rx="41" ry="74"/><circle cx="228" cy="62" r="8" fill="currentColor"/></g><path d="M130 46Q131 83 167 85Q131 87 130 124Q128 87 93 85Q128 83 130 46" fill="currentColor"/></svg>';

function buildHeader(isHome) {
  return `<header class="topbar"><div class="topbar__in">${brand}<nav><a class="list ${isHome ? 'is-current' : ''}" href="#/">项目</a>${room}${contactBtn}</nav></div></header>`;
}

const footer = `<footer><span>shy　/　AI 产品经理 · Agent 应用方向</span><div class="footer__actions"><a class="footer__room" href="?room">进入 3D 房间 ↗</a><button type="button" data-contact>联系我</button></div></footer>`;

const contactDialog = `<dialog class="contact-dialog" id="contact-dialog">
  <div class="dialog__head">
    <div>
      <h2>联系 shy</h2>
      <p>欢迎交流 AI 产品实习机会和项目体验。</p>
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

function gallery() {
  return `<section class="hero">
      <div class="hero__copy">
        <span class="status">正在寻找 AI 产品经理实习</span>
        <h1>你好，我是 <em>shy</em><span>.</span></h1>
        <p>我关注 AI 助手如何完成实际任务，从整理文件、修改订单，到预订会议室。</p>
      </div>
      ${mark}
    </section>
    <div class="label"><h2>精选项目</h2><span>01 — 03</span></div>
    <section class="grid">
      ${cases
        .map(
          (c, i) => `<a class="tile" href="#/${c.id}">
            <div class="cover tone${i}"><img src="${c.image}" alt="${esc(c.name)} 界面" loading="${i === 0 ? 'eager' : 'lazy'}" /></div>
            <div class="caption"><span>0${i + 1}　/　${esc(c.type)}</span><i>↗</i></div>
            <h3>${esc(c.name)}</h3>
            <p>${esc(c.intro)}</p>
            <div class="tile__foot">
              <em class="tile__badge">${esc(c.result)}</em>
              <strong>查看项目　→</strong>
            </div>
          </a>`
        )
        .join('')}
    </section>`;
}

function detail(c, i) {
  const d = c.detail;
  const next = cases[(i + 1) % cases.length];
  return `<article class="case-article">
    <a class="back" href="#/">← 全部项目</a>
    <div class="intro">
      <div class="intro__text">
        <small>0${i + 1}　/　${esc(c.type)}</small>
        <h1>${esc(c.name)}</h1>
        <p>${esc(d.background)}</p>
        <div class="tags">${c.stack.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      </div>
      <figure class="shot-figure">
        <button type="button" class="frame tone${i}" data-zoom aria-label="放大界面截图">
          <img src="${c.shots[0][0]}" alt="${esc(c.name)} · ${esc(c.shots[0][1])}" />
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
          <button type="button" class="zoom-trigger" data-zoom>放大查看 ↗</button>
        </figcaption>
      </figure>
    </div>

    <section class="case-sec">
      <h2>我的工作</h2>
      <p>${esc(d.role)}</p>
    </section>

    <section class="case-sec">
      <h2>任务流程</h2>
      <ol class="flow-list">${c.flow.map((t) => `<li><span>${esc(t)}</span></li>`).join('')}</ol>
    </section>

    <section class="case-sec">
      <h2>${esc(c.focus)}</h2>
      <blockquote>${esc(c.example[0])}</blockquote>
      <p>${esc(c.example[1])}</p>
      <p>${esc(c.example[2])}</p>
    </section>

    <section class="case-sec">
      <h2>验证结果</h2>
      <b class="result-pill">${esc(c.result)}</b>
      ${
        i
          ? `<p>四个固定模拟场景中，直接完成的任务从 2 项增加到 4 项。复测使用离线规则和演示数据，未统计真实用户成功率。</p>`
          : ''
      }
      ${d.results.map((r) => `<p>${esc(r)}</p>`).join('')}
    </section>

    ${
      c.compare
        ? `<section class="case-sec">
            <h2>竞品对照</h2>
            <a class="source" href="${esc(c.compare[1])}" target="_blank" rel="noopener noreferrer">${esc(c.compare[0])} ↗</a>
            <p>${esc(c.compare[2])}</p>
          </section>`
        : ''
    }

    ${[
      ['产品架构与取舍', d.architecture],
      ['完整操作流程', d.walkthrough],
    ]
      .map(
        ([title, rows]) =>
          `<details class="case-details"><summary><span>${esc(title)}</span><i aria-hidden="true"></i></summary><div class="details__body">${rows
            .map((t) => `<p>${esc(t)}</p>`)
            .join('')}</div></details>`
      )
      .join('')}

    <nav class="case-nav" aria-label="项目切换">
      <a class="case-nav__all" href="#/">← 返回全部项目</a>
      <a class="next" href="#/${next.id}">下一个项目　${esc(next.name)} →</a>
    </nav>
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
