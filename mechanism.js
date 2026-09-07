// User-triggered, finite playback; the ordered explanation also works without JS.
const mechanism = document.getElementById('flows');
if (mechanism) {
  const steps = [...mechanism.querySelectorAll('[data-fee-step]')];
  const play = document.getElementById('followFee');
  const pause = document.getElementById('pauseFee');
  const status = document.getElementById('feeStatus');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let timer;
  const duration = 4200;
  function stop() {
    clearTimeout(timer);
    timer = undefined;
    mechanism.classList.add('is-paused');
    mechanism.classList.remove('is-playing');
    pause.hidden = true;
    play.innerHTML = current === steps.length - 1 ? 'Replay the journey <span aria-hidden="true">↺</span>' : 'Continue the journey <span aria-hidden="true">→</span>';
  }
  function show(index) {
    current = index;
    mechanism.dataset.step = index;
    mechanism.classList.toggle('has-burned', index >= 1);
    mechanism.querySelector('.mechanism__rise').textContent = index >= 3 ? 'strengthened 2x' : 'strengthened';
    steps.forEach((step, i) => {
      step.classList.toggle('is-active', i === index);
      step.querySelector('button').setAttribute('aria-pressed', String(i === index));
    });
    status.textContent = `${index + 1} of ${steps.length}. ${steps[index].querySelector('p').textContent}`;
    play.innerHTML = !pause.hidden ? 'Following fee…' : index === steps.length - 1 ? 'Replay the journey <span aria-hidden="true">↺</span>' : 'Continue the journey <span aria-hidden="true">→</span>';
  }
  function advance() {
    if (current === steps.length - 1) { stop(); return; }
    show(current + 1);
    timer = setTimeout(advance, duration);
  }
  steps.forEach((step, index) => {
    const heading = step.querySelector('h4');
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = heading.innerHTML;
    heading.replaceChildren(button);
    step.querySelector('p').hidden = true;
    button.addEventListener('click', () => {
      stop();
      mechanism.classList.add('has-started');
      mechanism.classList.remove('is-paused');
      show(index);
    });
  });
  play.addEventListener('click', () => {
    stop();
    mechanism.classList.add('has-started');
    mechanism.classList.remove('is-paused');
    if (current === steps.length - 1) show(0);
    else if (reduced.matches) show(current + 1);
    if (!reduced.matches) {
      pause.hidden = false;
      mechanism.classList.add('is-playing');
      play.textContent = 'Following fee…';
      timer = setTimeout(advance, duration);
    }
  });
  pause.addEventListener('click', stop);
  reduced.addEventListener('change', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  mechanism.classList.add('is-ready');
  mechanism.querySelector('.mechanism__controls').hidden = false;
  status.hidden = false;
  show(0);
  play.innerHTML = 'Follow a fee <span aria-hidden="true">→</span>';
}
