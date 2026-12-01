(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const projects = [...document.querySelectorAll('.project-image-link')].map(link => {
    const canvas = document.createElement('canvas');
    canvas.className = 'project-curl';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    canvas.hidden = true;
    if (ctx) link.append(canvas);
    return {link, image: link.querySelector('img'), canvas, ctx};
  });

  let lastScroll = scrollY;
  let lastTime = performance.now();
  let strength = 0;
  let frame = 0;

  function render(now) {
    frame = 0;
    const dt = Math.max(8, now - lastTime);
    const delta = scrollY - lastScroll;
    lastScroll = scrollY;
    lastTime = now;
    const target = reducedMotion.matches ? 0 : .06 * Math.min(1, Math.abs(delta) / dt / .8);
    strength += (target - strength) * (1 - Math.exp(-Math.min(dt, 100) / (target > strength ? 25 : 175)));

    for (const {link, image, canvas, ctx} of projects) {
      const rect = link.getBoundingClientRect();
      const active = !reducedMotion.matches && strength > .001 && ctx && image.naturalWidth
        && rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight;
      link.classList.toggle('is-curling', Boolean(active));
      canvas.hidden = !active;
      if (!active) continue;

      const density = Math.min(devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(rect.width * density));
      const height = Math.max(1, Math.round(rect.height * density));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.clearRect(0, 0, width, height);
      const band = Math.max(1, Math.round(2 * density));
      for (let y = 0; y < height; y += band) {
        const rows = Math.min(band, height - y);
        const centeredY = 2 * (y + rows / 2) / height - 1;
        const profile = 1 - Math.sqrt(Math.max(0, 1 - centeredY ** 2));
        const sampleWidth = image.naturalWidth * (1 - strength * profile);
        const sampleLeft = (image.naturalWidth - sampleWidth) / 2;
        ctx.drawImage(image, sampleLeft, y * image.naturalHeight / height,
          sampleWidth, rows * image.naturalHeight / height, 0, y, width, rows);
      }
    }
    if (strength > .001 && !reducedMotion.matches) frame = requestAnimationFrame(render);
  }

  function schedule(event) {
    if (frame) return;
    if (event.type === "scroll" && performance.now() - lastTime > 40) lastTime = performance.now() - 16;
    frame = requestAnimationFrame(render);
  }
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule);
  reducedMotion.addEventListener('change', schedule);
})();

