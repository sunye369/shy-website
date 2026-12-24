if (new URLSearchParams(location.search).has('room')) {
  document.body.dataset.mood = 'sunset';
  document.body.replaceChildren(document.querySelector('#room-template').content);
  import('./main.js');
} else {
  delete document.body.dataset.mood;
  import('./showcase.js');
}
