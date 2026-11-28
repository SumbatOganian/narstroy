(() => {
  const root = document.scrollingElement;
  const indicator = document.querySelector(".page-progress");
  if (!root || !indicator) return;

  let frame = 0;

  function render() {
    frame = 0;
    const distance = root.scrollHeight - root.clientHeight;
    const progress = distance > 0 ? Math.min(1, Math.max(0, root.scrollTop / distance)) : 0;
    indicator.hidden = distance <= 0;
    indicator.style.setProperty("--page-progress", progress);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  root.classList.add("has-page-progress");
  render();

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("pageshow", schedule);
  window.visualViewport?.addEventListener("resize", schedule);
  new ResizeObserver(schedule).observe(document.body);
})();
