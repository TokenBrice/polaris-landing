/* Keep every market readable until the controls are ready. */
(() => {
  const root = document.getElementById('markets');
  if (!root) return;
  const buttons = [...root.querySelectorAll('.markets__choice')];
  const panels = [...root.querySelectorAll('.markets__panel')];
  function select(button) {
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    panels.forEach(panel => { panel.hidden = panel.id !== button.getAttribute('aria-controls'); });
  }
  buttons.forEach(button => button.addEventListener('click', () => select(button)));
  select(buttons[0]);
  root.querySelector('.markets__selector').hidden = false;
})();
