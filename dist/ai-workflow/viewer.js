const dialog = document.querySelector('dialog');
const image = dialog.querySelector('img');
const menu = document.querySelector('#menu');
const toc = document.querySelector('#toc');
const activePointers = new Map();
let scale = 1;
let x = 0;
let y = 0;
let moved = false;

function draw() {
  image.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
}
function zoom(next, centerX, centerY) {
  const clamped = Math.min(8, Math.max(0.65, next));
  const ratio = clamped / scale;
  x = centerX - innerWidth / 2 - (centerX - innerWidth / 2 - x) * ratio;
  y = centerY - innerHeight / 2 - (centerY - innerHeight / 2 - y) * ratio;
  scale = clamped;
  draw();
}
document.querySelectorAll('.figure').forEach(button => {
  button.addEventListener('click', () => {
    const original = button.querySelector('img');
    image.src = original.currentSrc || original.src;
    image.alt = original.alt;
    image.classList.toggle('similar-crop', Boolean(button.closest('.similar-stage')));
    image.classList.toggle('crop-workflow', button.classList.contains('crop-workflow'));
    scale = 1;
    x = y = 0;
    draw();
    dialog.showModal();
  });
});
dialog.addEventListener('wheel', event => {
  event.preventDefault();
  zoom(scale * Math.exp(-event.deltaY * 0.002), event.clientX, event.clientY);
}, { passive: false });
dialog.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  if (!activePointers.size) moved = false;
  else moved = true;
  dialog.setPointerCapture(event.pointerId);
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY });
});
dialog.addEventListener('pointermove', event => {
  const previous = activePointers.get(event.pointerId);
  if (!previous) return;
  const next = { ...previous, x: event.clientX, y: event.clientY };
  const other = [...activePointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
  if (other) {
    const distance = Math.hypot(previous.x - other.x, previous.y - other.y);
    if (distance > 0) {
      zoom(scale * Math.hypot(next.x - other.x, next.y - other.y) / distance, (previous.x + other.x) / 2, (previous.y + other.y) / 2);
    }
    x += (next.x - previous.x) / 2;
    y += (next.y - previous.y) / 2;
  } else {
    if (Math.hypot(next.x - next.startX, next.y - next.startY) > 5) moved = true;
    if (moved) {
      x += next.x - previous.x;
      y += next.y - previous.y;
    }
  }
  activePointers.set(event.pointerId, next);
  draw();
});
dialog.addEventListener('pointerup', event => {
  if (!activePointers.delete(event.pointerId)) return;
  if (!moved && !activePointers.size) dialog.close();
});
dialog.addEventListener('pointercancel', event => {
  activePointers.delete(event.pointerId);
  moved = true;
});
dialog.addEventListener('close', () => {
  activePointers.clear();
  image.removeAttribute('src');
});
function showToc(show) {
  toc.classList.toggle('visible', show);
  menu.setAttribute('aria-expanded', String(show));
}
menu.addEventListener('click', () => showToc(!toc.classList.contains('visible')));
toc.addEventListener('click', event => {
  if (event.target.closest('a')) showToc(false);
});
function markSection() {
  toc.querySelectorAll('a').forEach(link => {
    if (link.hash === location.hash) {
      link.setAttribute('aria-current', 'location');
      link.closest('details').open = true;
    }
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange', markSection);
markSection();

const railToggle = document.querySelector('#rail-toggle');
railToggle.addEventListener('click', () => {
  const collapsed = document.body.classList.toggle('rail-collapsed');
  const label = collapsed ? '展开侧栏' : '收起侧栏';

  railToggle.setAttribute('aria-expanded', String(!collapsed));
  railToggle.setAttribute('aria-label', label);
  railToggle.title = label;
  railToggle.textContent = collapsed ? '展开目录' : '收起目录';
});



const panorama = document.querySelector('.panorama');
if (panorama) {
  let pointer = null;
  let dragged = false;
  panorama.addEventListener('pointerdown', event => {
    dragged = false;
    if (event.pointerType === 'touch' || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, scroll: panorama.scrollLeft };
    event.target.setPointerCapture(event.pointerId);
  });
  panorama.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    const offset = event.clientX - pointer.x;
    if (!dragged && Math.abs(offset) < 5) return;
    dragged = true;
    panorama.scrollLeft = pointer.scroll - offset;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    panorama.addEventListener(type, () => { pointer = null; });
  }
  panorama.addEventListener('click', event => {
    if (!dragged || event.detail === 0) return;
    event.stopPropagation();
    dragged = false;
  }, true);
}



const tocLinks = [...toc.querySelectorAll('a')].map(link => ({
  link, section: document.getElementById(link.hash.slice(1))
})).filter(item => item.section);
let scrollFrame = 0;
window.addEventListener('scroll', () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    let current = null;
    for (const item of tocLinks) {
      if (item.section.getBoundingClientRect().top > Math.max(110, innerHeight * .28)) break;
      current = item.link;
    }
    for (const {link} of tocLinks) {
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  });
}, {passive: true});
document.addEventListener('click', event => {
  if (toc.contains(event.target) || menu.contains(event.target) || railToggle.contains(event.target) || dialog.open || event.target.closest('main button')) return;
  showToc(false);
  if (!document.body.classList.contains('rail-collapsed')) railToggle.click();
});

