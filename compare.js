/* The eight source/edit pairs follow the order of Figure 1. */
(() => {
  const examples = [
    ['scale', 'Visual text', '“LOVE”', '“SCALE”', 'Billboard reading “Love is all you need”', 'Billboard reading “Scale is all you need”'],
    ['style_watercolor', 'Style', 'Photo', 'Watercolor', 'Photograph of a castle', 'Watercolor of the same castle'],
    ['kite', 'Quantity', 'One kite', 'Two kites', 'A child flying a red kite', 'The child flying two red kites'],
    ['vase', 'Shape', 'Jug', 'Round vase', 'Pink flowers in a white jug', 'Pink flowers in a round vase'],
    ['replace', 'Replacement', 'Duck', 'Swan', 'A duck on rippling water', 'A white swan on the water'],
    ['color', 'Color', 'Orange lizard', 'Green lizard', 'An orange lizard on a rock by the sea', 'A green lizard on the same rock'],
    ['temple', 'Background', 'Church', 'Temple of Heaven', 'A camera facing a church', 'A camera facing the Temple of Heaven'],
    ['umbrella', 'Removal / pose', 'With umbrella', 'Without umbrella', 'A person holding an umbrella in the rain', 'The person walking without an umbrella']
  ];

  function start() {
    const viewer = document.createElement('dialog');
    viewer.className = 'fv-view';
    viewer.id = 'fv-comparison';
    viewer.setAttribute('aria-labelledby', 'fv-title');
    viewer.innerHTML = `
      <div class="fv-head">
        <h2 id="fv-title">FV-Inv <span>Image comparisons</span></h2>
        <button type="button" class="fv-close" aria-label="Close comparison" autofocus>×</button>
      </div>
      <div class="fv-body">
        <div class="fv-stage">
          <img class="fv-result" draggable="false" alt="">
          <img class="fv-source" draggable="false" alt="">
          <div class="fv-tags" aria-hidden="true"><span>Source</span><span>FV-Inv</span></div>
          <div class="fv-split" aria-hidden="true"><span>↔</span></div>
          <input aria-label="Source image visibility" aria-describedby="fv-help" type="range" min="0" max="100" value="50">
        </div>
        <div class="fv-panel">
          <div class="fv-controls">
            <span role="status" aria-atomic="true"></span>
            <button type="button" aria-label="Previous example">←</button>
            <button type="button" aria-label="Next example">→</button>
          </div>
          <p id="fv-help">Drag the divider or use the arrow keys to compare.</p>
          <div class="fv-options" role="group" aria-label="Editing examples">
            ${examples.map(([, name]) => `<button type="button">${name}</button>`).join('')}
          </div>
          <div class="fv-credit">
            <a href="fv-inv.jpg" target="_blank" rel="noopener">Open full figure <span aria-hidden="true">↗</span></a>
            <small>Source images from FlowEdit and HQ-Edit.</small>
          </div>
        </div>
      </div>`;
    document.body.append(viewer);
    const find = selector => viewer.querySelector(selector);
    const stage = find('.fv-stage');
    const slider = find('input');
    const choices = [...viewer.querySelectorAll('.fv-options button')];
    const arrows = viewer.querySelectorAll('.fv-controls button');
    let index = 0;
    let opener;

    function updateSplit() {
      stage.style.setProperty('--split', slider.value + '%');
      find('.fv-tags span:first-child').style.visibility = slider.valueAsNumber < 28 ? 'hidden' : 'visible';
      find('.fv-tags span:last-child').style.visibility = slider.valueAsNumber > 72 ? 'hidden' : 'visible';
      slider.setAttribute('aria-valuetext', slider.value + '% source, ' + (100 - slider.valueAsNumber) + '% edited');
    }

    function showPair(number) {
      index = (number + examples.length) % examples.length;
      const [id, name, before, after, original, result] = examples[index];
      for (const [selector, suffix, alt] of [['.fv-source', 'src', original], ['.fv-result', 'edit', result]]) {
        const image = find(selector);
        image.alt = alt;
        image.src = id + '_' + suffix + '.jpg';
      }
      choices.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      find('[role="status"]').innerHTML = `<small>${index + 1} / ${examples.length} · ${name}</small>${before} → ${after}`;
      slider.value = 50;
      updateSplit();
    }

    slider.addEventListener('input', updateSplit);
    arrows[0].onclick = () => showPair(index - 1);
    arrows[1].onclick = () => showPair(index + 1);
    choices.forEach((button, i) => { button.onclick = () => showPair(i); });
    find('.fv-close').onclick = () => viewer.close();
    viewer.addEventListener('click', event => {
      if (event.target !== viewer) return;
      const r = viewer.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) viewer.close();
    });
    viewer.addEventListener('close', () => opener?.focus({ preventScroll: true }));
    document.addEventListener('click', event => {
      const trigger = event.target.closest('[data-compare]');
      if (!trigger || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = trigger;
      const n = Number(trigger.dataset.compare);
      showPair(Number.isInteger(n) && n >= 0 && n < examples.length ? n : 0);
      viewer.showModal();
      viewer.scrollTop = 0;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
