const DEMO_ALIASES = {
  catpal: 'catpal',
  ecommerce: 'ecommerce',
  'ecom-after-sales': 'ecommerce',
  office: 'office',
  'enterprise-office': 'office',
};

const demoMatch = location.pathname.match(/^\/demo(?:\/([^/]+))?\/?$/);

if (demoMatch) {
  delete document.body.dataset.mood;
  const raw = demoMatch[1] || 'catpal';
  const normalized = DEMO_ALIASES[raw];
  if (!normalized) {
    history.replaceState(null, '', '/demo/catpal');
  } else if (raw !== normalized) {
    history.replaceState(null, '', `/demo/${normalized}`);
  }
  import('./demo.js');
} else if (new URLSearchParams(location.search).has('room')) {
  document.body.dataset.mood = 'sunset';
  document.body.replaceChildren(document.querySelector('#room-template').content);
  import('./main.js');
} else {
  delete document.body.dataset.mood;
  import('./showcase.js');
}
