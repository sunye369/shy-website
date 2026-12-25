import './demo.css';

const configs = {
  catpal: [
    'CatPal',
    'catpal',
    '试试让助手记住一条偏好，再新建对话或模拟断线重连，检查记忆与文件是否保留且不重复写入。',
    '我喜欢简短回答',
    '记住我喜欢简短回答|新建对话|查看记忆|忘掉偏好|保存笔记|读取笔记|模拟断线重连|访问工作区外文件',
    '#e4effc',
  ],
  ecommerce: [
    '店小蜜',
    'ecom-after-sales',
    '选一笔订单，查看物流或申请售后。改址和退款需最后确认；确认前改口或改错地址会自动作废旧草稿。',
    '第二个到哪了？',
    '我的订单|物流跟踪|改收货地址|申请退款|退货政策',
    '#edf5f2',
  ],
  office: [
    '星辰办公',
    'enterprise-office',
    '先以员工身份订会议室或提请假（输反时间只需补改时间），再切换到主管身份审批并回看结果。',
    '帮我预订明天14:00到15:00的启明会议室，主题项目复盘',
    '报销发票丢了怎么办|查年假|我要请假|预订会议室|审批进度|查看预订',
    '#f3f4fa',
  ],
};

const rawMode = location.pathname.split('/')[2];
const modeMap = {
  catpal: 'catpal',
  ecommerce: 'ecommerce',
  'ecom-after-sales': 'ecommerce',
  office: 'office',
  'enterprise-office': 'office',
};
const mode = modeMap[rawMode] || 'catpal';
const [name, slug, welcome, example, shortcuts, themeHex] = configs[mode];
const key = 'shy.demo.1.' + mode;
const cat = mode === 'catpal';
const shop = mode === 'ecommerce';
const office = mode === 'office';

const themeMeta = document.querySelector('#theme-color-meta');
if (themeMeta) themeMeta.setAttribute('content', themeHex);

const escape = (t) =>
  String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const initial = () => ({
  history: [[], []],
  role: 0,
  memory: '',
  file: '',
  lastReceipt: '',
  pending: null,
  meetings: [],
  requests: [],
  orders: [
    { item: '无线蓝牙耳机', price: 199, status: '已签收' },
    { item: '益智积木套装', price: 258, status: '运输中' },
    { item: '智能保温杯与 T 恤', price: 207, status: '待发货', address: '示例路 12 号' },
  ],
});

function loadState() {
  const base = initial();
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      ...base,
      ...parsed,
      history:
        Array.isArray(parsed.history) && parsed.history.length >= 2
          ? [
              Array.isArray(parsed.history[0]) ? parsed.history[0] : [],
              Array.isArray(parsed.history[1]) ? parsed.history[1] : [],
            ]
          : base.history,
      orders: Array.isArray(parsed.orders) && parsed.orders.length === 3 ? parsed.orders : base.orders,
      meetings: Array.isArray(parsed.meetings) ? parsed.meetings : [],
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      role: office && parsed.role === 1 ? 1 : 0,
    };
  } catch {
    return base;
  }
}

let s = loadState();

document.title = name + ' · 在线体验';
document.body.className = mode;

const demoNav = [
  ['catpal', 'CatPal'],
  ['ecommerce', '店小蜜'],
  ['office', '星辰办公'],
]
  .map(
    ([m, label]) =>
      `<a class="demo-tab ${m === mode ? 'is-active' : ''}" href="/demo/${m}">${label}</a>`
  )
  .join('');

document.body.innerHTML = `
<header class="demo-header">
  <div class="demo-header__left">
    <a class="demo-back" href="/">← 作品集</a>
    <nav class="demo-tabs" aria-label="切换演示项目">${demoNav}</nav>
  </div>
  <div class="demo-header__right">
    <a class="demo-case-link" href="/#/${slug}">项目案例 ↗</a>
    <button type="button" id="reset">重置演示</button>
  </div>
</header>
<main>
  <aside>
    <div class="aside-top">
      <div class="brand"><span>${cat ? 'C' : shop ? '蜜' : '✦'}</span><h1>${name}</h1></div>
      <small class="demo-badge">离线规则 · 模拟数据</small>
    </div>
    <p class="aside-desc">${welcome}</p>
    ${office ? '<div class="roles" role="tablist" aria-label="切换角色"><button type="button">员工视角</button><button type="button">主管审批</button></div>' : ''}
    <section id="state" aria-label="实时业务状态"></section>
  </aside>
  <section class="chat">
    <div class="heading">
      <b>${cat ? '个人工作区' : shop ? '售后服务中心' : '企业办公助手'}</b>
      <small id="scope"></small>
    </div>
    <div id="feed" role="log" aria-label="对话内容"></div>
    <div id="actions" aria-label="快捷操作"></div>
    <form>
      <input aria-label="输入消息" maxlength="150" autocomplete="off" />
      <button type="submit">发送</button>
    </form>
    <small id="notice">状态保存在当前标签页 sessionStorage（刷新不丢失，可随时点击右上角重置）</small>
  </section>
</main>`;

const $ = (q) => document.querySelector(q);
const input = $('input');
const button = (t, fn, parent) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = t;
  b.onclick = fn;
  parent.append(b);
};

function render() {
  try {
    sessionStorage.setItem(key, JSON.stringify(s));
  } catch {
    $('#notice').textContent = '浏览器未允许存储，刷新后将丢失记录';
  }
  const manager = office && s.role === 1;
  document.querySelectorAll('.roles button').forEach((b, i) => {
    b.setAttribute('aria-pressed', String(i === s.role));
    b.onclick = () => {
      if (i === s.role) return;
      s.role = i;
      s.pending = null;
      input.value = '';
      render();
    };
  });
  $('#scope').textContent = cat
    ? '虚拟目录 /workspace'
    : shop
      ? '模拟买家 · 张伟'
      : manager
        ? '李四 · 部门主管'
        : '张三 · 正式员工';

  const state = $('#state');
  state.replaceChildren();
  function record(title, text, options = []) {
    const card = document.createElement('div');
    card.className = 'state-card';
    card.innerHTML = '<b>' + escape(title) + '</b><div class="state-card__meta">' + escape(text) + '</div>';
    if (options.length) {
      const row = document.createElement('div');
      row.className = 'state-card__btns';
      for (const [label, fn] of options) button(label, fn, row);
      card.append(row);
    }
    state.append(card);
  }

  if (cat) {
    record('偏好记忆', s.memory || '暂无偏好');
    record('工作区 / 笔记.txt', s.file || '暂无文件');
  } else if (shop) {
    s.orders.forEach((o, i) =>
      record(
        o.item,
        '#100' + (i + 1) + ' · ¥' + o.price + ' · ' + o.status + (o.address ? '\n收货地址：' + o.address : ''),
        [
          ['查物流', () => ask('查物流 100' + (i + 1))],
          ...(o.status === '待发货' ? [['改地址', () => ask('改地址 100' + (i + 1))]] : []),
          ...(o.status !== '已退款' ? [['退款', () => ask('申请退款 100' + (i + 1))]] : []),
        ]
      )
    );
  } else {
    const pendingCount = s.requests.filter((r) => r.status === '待审批').length;
    record(manager ? '待我审批' : '可用年假', manager ? pendingCount + ' 条' : balance() + ' 天');
    s.requests.forEach((r, i) =>
      record(
        '张三 · ' + r.days + ' 天年假',
        r.status + ' · ' + r.note,
        manager && r.status === '待审批' ? ['通过', '驳回'].map((a) => [a, () => decide(i, a)]) : []
      )
    );
    if (!manager) {
      s.meetings.forEach((m) => record('明天 · 启明会议室', m.text));
    }
  }

  const feed = $('#feed');
  feed.replaceChildren();
  const history = s.history[s.role];
  if (!history.length) {
    feed.innerHTML =
      '<div class="empty-state"><h2>' +
      (manager ? '待办审批工作台' : cat ? '今天想聊什么？' : shop ? '你好，有什么可以帮你？' : '今天要办什么事？') +
      '</h2><p>' +
      (manager
        ? '在左侧/上方待办卡片直接点击「通过」或「驳回」。若当前无待办，请先切回员工视角提交请假申请。'
        : welcome) +
      '</p></div>';
  }
  for (const [who, line] of history) {
    const el = document.createElement('div');
    const isDraft = who === 'reply' && line.startsWith('请核对后确认');
    el.className = isDraft ? 'reply reply--draft' : who;
    el.textContent = line;
    feed.append(el);
  }

  const bar = $('#actions');
  bar.replaceChildren();
  const p = s.pending;
  let choices;
  if (manager) {
    const firstPendingIdx = s.requests.findIndex((r) => r.status === '待审批');
    choices =
      firstPendingIdx >= 0
        ? ['查看待办', '通过首条申请', '驳回首条申请']
        : ['查看待办'];
  } else if (p) {
    choices = [...(p.ready ? ['确认', '修改'] : []), ...(p.samples || []), '取消'];
  } else {
    choices = shortcuts.split('|');
  }

  choices.forEach((t) => {
    if (manager && t === '通过首条申请') {
      const idx = s.requests.findIndex((r) => r.status === '待审批');
      button(t, () => decide(idx, '通过'), bar);
    } else if (manager && t === '驳回首条申请') {
      const idx = s.requests.findIndex((r) => r.status === '待审批');
      button(t, () => decide(idx, '驳回'), bar);
    } else {
      button(t, () => ask(t), bar);
    }
  });

  feed.scrollTop = feed.scrollHeight;
  input.placeholder = p?.hint || (manager ? '输入「查看待办」或直接审批申请' : '试试输入「' + example + '」');
}

function say(t) {
  s.history[s.role].push(['reply', t]);
  s.history[s.role] = s.history[s.role].slice(-32);
  render();
}

function decide(i, a) {
  const r = s.requests[i];
  if (s.role !== 1 || !r || r.status !== '待审批') return;
  s.history[1].push(['me', `${a}：张三的 ${r.days} 天年假申请`]);
  r.status = '已' + a;
  say('张三的 ' + r.days + ' 天年假申请' + r.status + '。切回「员工视角」即可查看最新审批进度。');
}

function balance() {
  return 5 - s.requests.reduce((n, r) => n + (r.status === '已驳回' ? 0 : r.days), 0);
}

function promptFor(kind, hint, samples = [], data = {}) {
  s.pending = { kind, hint, samples, ...data };
  say(hint);
}

function draft(kind, text, data, revokedNote = '') {
  s.pending = { kind, ready: true, ...data };
  say('请核对后确认' + (revokedNote ? `（${revokedNote}）` : '') + '\n' + text + '\n当前尚未提交。');
}

function catTask(t, p) {
  if (t === '新建对话') {
    s.pending = null;
    s.history[0] = [];
    return say('新对话已开启，偏好记忆与工作区文件已保留。');
  }
  if (/工作区外|\.\.|[\\/]|[a-z]:/i.test(t)) {
    s.pending = null;
    return say('已拒绝访问：受限模式仅允许读写工作区内的 笔记.txt，工作区外路径未发生更改。');
  }
  if (/断线|重连/.test(t)) {
    s.pending = null;
    if (s.file) {
      return say(
        `已模拟断线回连并核对任务回执：笔记.txt 内容为「${s.file}」（仅写入 1 次，无重复追加）${s.memory ? `；偏好记忆「${s.memory}」在线` : ''}。`
      );
    }
    return say(
      `已模拟断线回连：当前无待写入文件任务${s.memory ? `，偏好记忆「${s.memory}」已恢复` : '，可先保存一条笔记再测试重连去重'}。`
    );
  }
  if (/忘掉|忘记|清除记忆/.test(t)) {
    s.pending = null;
    s.memory = '';
    return say('偏好已删除。');
  }
  if (/查看记忆|记得|我的偏好|喜欢什么/.test(t)) {
    s.pending = null;
    return say(s.memory ? '记得你说过「' + s.memory + '」。' : '还没有记忆。可以说“记住我喜欢简短回答”。');
  }
  if (/^记住|^我喜欢/.test(t)) {
    s.pending = null;
    const value = t.replace(/^记住[：:]?/, '').trim();
    if (!value) return say('请在“记住”后写下偏好。');
    s.memory = value;
    return say('记下了「' + value + '」。试试新建对话后查看记忆。');
  }
  if (/^(?:读取|打开)笔记$/.test(t) || (!p && /读取|打开笔记/.test(t))) {
    s.pending = null;
    return say(s.file ? '笔记.txt 内容：' + s.file : '还没有文件，先试试保存笔记。');
  }
  if (p?.kind === 'note' || /^保存笔记/.test(t)) {
    const value = t.replace(/^保存笔记[：:]?/, '').trim();
    if (!value) return promptFor('note', '请输入要保存到 笔记.txt 的内容：', ['周五复盘项目演示', '周三整理用户访谈纪要']);
    s.pending = null;
    s.file = value;
    s.lastReceipt = value;
    return say('已保存到虚拟工作区的 笔记.txt（单次覆盖写入）。可点击「模拟断线重连」或「读取笔记」核对。');
  }
  say('你好！我可以记住偏好、读写工作区笔记、拦截越界路径，或演示断线重连去重。请选择下方快捷任务。');
}

function parseOrderIndex(t) {
  const m = t.match(/(?:#?100([123])(?!\s*[号弄室栋幢楼米])|第\s*([123一二三])\s*(?:个|笔|单)?)/);
  if (!m) return undefined;
  const token = m[1] || m[2];
  return '一二三'.includes(token) ? '一二三'.indexOf(token) : Number(token) - 1;
}

function sale(t, p) {
  const pickedIdx = parseOrderIndex(t);
  if (/(?:^|\D)100[4-9](?!\s*[号弄室栋幢楼米])/.test(t)) {
    s.pending = null;
    return say('未找到该订单号，请使用当前账号下的三个演示订单（#1001 ~ #1003）。');
  }
  if (/退货政策/.test(t)) {
    s.pending = null;
    return say('演示规则：签收 7 天内可申请退货退款；待发货订单支持直接改收货地址；运输中的订单需人工联系快递核实拦截。');
  }
  if (/我的订单/.test(t)) {
    s.pending = null;
    return say(
      s.orders.map((a, k) => '#100' + (k + 1) + '　' + a.item + ' · ' + a.status).join('\n') +
        '\n可以追问“第二个到哪了？”或选择待发货订单改地址。'
    );
  }

  const i = pickedIdx !== undefined ? pickedIdx : p?.i;
  const o = i !== undefined ? s.orders[i] : undefined;

  const wantsLogistics = /物流|快递|到哪/.test(t);
  const wantsAddress =
    /地址|改址/.test(t) ||
    /(?:不退|别退|取消退).*(?:改|换)/.test(t) ||
    (p && /(?:改成|改为|换到)\s*\S{3,}/.test(t));
  const wantsRefund = !/不退|别退|先不退/.test(t) && /退款|退货/.test(t);

  const kind = wantsLogistics ? '物流' : wantsAddress ? '地址' : wantsRefund ? '退款' : p?.kind;
  if (!kind) return say('可查询订单和物流、改收货地址或申请退款。请选择下方操作。');

  const switchedFromOldDraft = Boolean(p?.ready && (p.kind !== kind || (pickedIdx !== undefined && pickedIdx !== p.i)));

  if (!o) {
    return promptFor(
      kind,
      '请选择要办理' + (kind === '地址' ? '改收货地址' : kind) + '的订单：',
      s.orders.map((a, k) => '100' + (k + 1) + ' ' + a.item)
    );
  }

  if (kind === '物流') {
    s.pending = null;
    return say(o.item + '（#100' + (i + 1) + '）· ' + o.status + (i === 1 ? '\n上海转运中心 → 浦东派送网点' : ''));
  }
  if (o.status === '已退款') {
    s.pending = null;
    return say('该订单已退款办结，不能重复发起售后操作。');
  }
  if (o.status === '运输中') {
    s.pending = null;
    return say('包裹已在运输途中，系统无法直接改单，需转人工联系快递核实拦截或改派。');
  }
  if (kind === '退款') {
    return draft(
      '退款',
      '#100' + (i + 1) + ' ' + o.item + ' · 模拟退款 ¥' + o.price,
      { i },
      switchedFromOldDraft ? '原待确认草稿已作废' : ''
    );
  }
  if (o.status !== '待发货') {
    s.pending = null;
    return say('该订单已签收，无法修改收货地址（签收 7 天内可申请退款）。');
  }

  const extracted =
    t
      .match(/(?:改成|改为|换到|新地址[：:\s]*)(.+)/)?.[1]
      ?.replace(/[。！!，,\s]+$/, '')
      .trim() ||
    (p?.kind === '地址' && !p.ready && p.i === i && pickedIdx === undefined && !/改地址|改收货地址/.test(t)
      ? t.replace(/[。！!，,\s]+$/, '').trim()
      : '');

  if (extracted.length < 4) {
    const note = p?.ready ? '（旧确认卡已作废）' : '';
    return promptFor(
      '地址',
      '已选订单 #100' + (i + 1) + '（' + o.item + '）' + note + '，请输入完整的新收货地址：',
      ['示例路 21 号', '海棠街 36 号'],
      { i }
    );
  }

  const replacedOldAddr = Boolean(p?.ready && (p.kind !== '地址' || p.value !== extracted));
  draft(
    '地址',
    '#100' + (i + 1) + ' ' + o.item + '\n原地址：' + o.address + '\n新地址：' + extracted,
    { i, value: extracted },
    replacedOldAddr ? '旧确认卡已作废' : ''
  );
}

function parseTopic(t) {
  const m = t.match(/主题(?:是|为)?[：:\s]*([^，,。；\n]+?)(?=(?:[，,\s]*(?:时间|时段|明天|\d{1,2}[:：]))|$)/);
  return m?.[1]?.trim();
}

function work(t, p) {
  if (s.role === 1) {
    const pendingList = s.requests.filter((r) => r.status === '待审批');
    return say(
      pendingList.length
        ? `当前有 ${pendingList.length} 条待审批申请：张三 · ${pendingList.map((r) => r.days + ' 天年假').join('、')}。请点击申请卡片或下方快捷按钮选择通过或驳回。`
        : '目前没有待审批申请。可切回「员工视角」发起新的请假申请。'
    );
  }
  if (/工资|薪资/.test(t)) {
    s.pending = null;
    return say('权限拦截：当前员工会话不支持查询他人或敏感薪资明细。');
  }
  if (/发票/.test(t)) {
    s.pending = null;
    return say('依据《费用报销制度》：丢失发票原则上不予报销；确有困难时请附情况说明并由部门主管签字核准。');
  }
  if (/进度/.test(t)) {
    s.pending = null;
    return say(s.requests.map((r) => '年假 ' + r.days + ' 天 · ' + r.status).join('\n') || '暂无已提交的审批申请。');
  }
  if (/查看预订/.test(t)) {
    s.pending = null;
    return say(s.meetings.map((m) => '明天 · 启明会议室 ' + m.text).join('\n') || '暂无会议室预订记录。');
  }
  if (/查年假|剩余|还有几天/.test(t)) {
    s.pending = null;
    return say('当前可用年假 ' + balance() + ' 天（已自动扣除审批中与已通过天数）。');
  }

  const wantsMeeting = /会议|预订|启明/.test(t);
  const wantsLeave = !wantsMeeting && (/请假|休假|休年假/.test(t) || (p?.kind === '请假' && !/\d{1,2}[:：]\d{2}/.test(t)));

  if (wantsLeave) {
    const daysMatch = t.match(/(-?\d+(?:\.\d+)?)\s*天/)?.[1] || (p?.kind === '请假' && /^\d+$/.test(t) ? t : '');
    const days = Number(daysMatch);
    if (!balance()) {
      s.pending = null;
      return say('当前可用年假余额为 0 天，无法发起新的年假申请。');
    }
    if (!daysMatch || !Number.isInteger(days) || days < 1 || days > balance()) {
      return promptFor(
        '请假',
        '明天起请几天年假？（当前可用 ' + balance() + ' 天）',
        ['1 天', '2 天', '3 天'].slice(0, balance())
      );
    }
    return draft('请假', '申请人：张三\n类型：年假 ' + days + ' 天（明天起）', { days }, p?.ready ? '已更新草稿天数' : '');
  }

  if (p?.kind === '会议' || wantsMeeting) {
    const topic = parseTopic(t) || p?.topic || '项目复盘';
    let times = (t.match(/\d{1,2}[:：]\d{2}/g) || []).map((x) => x.replace('：', ':'));
    if (times.length === 1 && p?.onlyStart && !/开始|从/.test(t)) {
      times = [p.onlyStart, times[0]];
    }

    const toMin = (x) => {
      const [h, m] = x.split(':').map(Number);
      return h < 24 && m < 60 ? h * 60 + m : NaN;
    };
    const busy = (a, b) => s.meetings.some((m) => a < m.end && b > m.start);
    const freeSamples = [14, 15, 10, 11, 16]
      .filter((h) => !busy(h * 60, (h + 1) * 60))
      .slice(0, 3)
      .map((h) => `${h}:00 到 ${h + 1}:00`);

    if (times.length === 1) {
      const startMin = toMin(times[0]);
      if (Number.isNaN(startMin)) {
        return promptFor('会议', `时间格式有误。已保留「启明会议室 · ${topic}」，请重新输入起止时段：`, freeSamples, { topic });
      }
      const nextHour = Math.min(23, Math.floor(startMin / 60) + 1);
      const endSamples = [`${String(nextHour).padStart(2, '0')}:00`, `${String(nextHour).padStart(2, '0')}:30`];
      return promptFor(
        '会议',
        `已记录「明天 · 启明会议室 · ${topic}」开始时间 ${times[0]}，请补充结束时间：`,
        endSamples,
        { topic, onlyStart: times[0] }
      );
    }

    const [start, end] = times.map(toMin);
    const conflict = times.length >= 2 && !Number.isNaN(start) && !Number.isNaN(end) && end > start && busy(start, end);

    if (times.length < 2 || Number.isNaN(start) || Number.isNaN(end) || !(end > start) || conflict) {
      const error = conflict
        ? '该时段已被预订，存在冲突。'
        : times.length >= 2
          ? '结束时间必须晚于开始时间（已保留会议室与主题，只需补充正确时间）。'
          : '';
      return promptFor(
        '会议',
        (error ? error + '\n' : '') + '明天 · 启明会议室 · 主题「' + topic + '」，请选择或输入时段：',
        freeSamples,
        { topic }
      );
    }

    const text = `${times[0]} – ${times[1]} · ${topic}`;
    return draft(
      '会议',
      '明天 · 启明会议室\n时段：' + times[0] + ' – ' + times[1] + '\n主题：' + topic,
      { start, end, text, topic },
      p?.ready ? '已按新时间更新草稿' : ''
    );
  }

  say('可查询报销制度、查年假、提交请假申请或预订明天的启明会议室。');
}

function ask(text) {
  const t = text.trim();
  if (!t) return;
  input.value = '';
  s.history[s.role].push(['me', t]);
  const p = s.pending;

  if (t === '取消') {
    s.pending = null;
    return say('已取消当前操作，未提交任何更改。');
  }
  if (t === '确认') {
    if (!p?.ready) return say('当前没有待确认的草稿。');
    s.pending = null;
    if (p.kind === '退款') {
      s.orders[p.i].status = '已退款';
      return say('模拟退款已执行，订单 #100' + (p.i + 1) + ' 状态已更新为「已退款」。');
    }
    if (p.kind === '地址') {
      s.orders[p.i].address = p.value;
      return say('订单 #100' + (p.i + 1) + ' 收货地址已更新为「' + p.value + '」。');
    }
    if (p.kind === '请假') {
      s.requests.unshift({ days: p.days, note: '明天起', status: '待审批' });
      return say('请假申请已提交（状态：待审批）。点击左侧「主管审批」即可切换视角处理。');
    }
    s.meetings.push(p);
    return say('预订成功：明天 · 启明会议室 ' + p.text);
  }
  if (p?.ready && t === '修改') {
    s.pending = null;
    if (p.kind === '地址') return sale('改地址 100' + (p.i + 1), { kind: '地址', i: p.i });
    if (p.kind === '退款') return sale('申请退款');
    return work(p.kind === '会议' ? '预订会议室' : '我要请假', { kind: p.kind, topic: p.topic });
  }
  if (cat) return catTask(t, p);
  if (shop) return sale(t, p);
  work(t, p);
}

$('form').onsubmit = (e) => {
  e.preventDefault();
  ask(input.value);
};

$('#reset').onclick = () => {
  try {
    sessionStorage.removeItem(key);
  } catch {}
  s = initial();
  input.value = '';
  render();
  const btn = $('#reset');
  btn.textContent = '已重置 ✓';
  setTimeout(() => {
    if (btn) btn.textContent = '重置演示';
  }, 1200);
};

render();
