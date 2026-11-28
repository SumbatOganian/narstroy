(() => {
  const footer = document.querySelector(".site-footer");
  const panel = footer.querySelector(".site-footer__panel");
  const copy = footer.querySelector(".site-footer__max button");
  const status = footer.querySelector('[role="status"]');
  const phone = footer.querySelector(".site-footer__phone");
  const topLink = footer.querySelector(".site-footer__up");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  if (navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(phone.href.slice(4));
        status.textContent = "Номер скопирован";
      } catch {
        status.textContent = "Нажмите и удерживайте номер, чтобы скопировать его.";
      }
    });
  }

  topLink.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reducedMotion.matches) return;
    event.preventDefault();
    document.querySelector("#top").scrollIntoView({ behavior: "smooth" });
    document.querySelector("#top").focus({ preventScroll: true });
  });

  const viewport = window.visualViewport;
  let pending = 0;

  function reveal() {
    pending = 0;
    if (reducedMotion.matches) {
      panel.style.removeProperty("transform");
      return;
    }
    const bounds = footer.getBoundingClientRect();
    const viewportBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
    const atPageEnd = document.documentElement.scrollHeight - window.scrollY - window.innerHeight <= 2;
    const visible = atPageEnd ? bounds.height : Math.max(0, viewportBottom - bounds.top);
    panel.style.transform = `translateY(${Math.min(0, visible - bounds.height)}px)`;
  }

  function scheduleReveal() {
    if (!pending) pending = requestAnimationFrame(reveal);
  }

  window.addEventListener("scroll", scheduleReveal, { passive: true });
  window.addEventListener("resize", scheduleReveal);
  window.addEventListener("pageshow", scheduleReveal);
  viewport?.addEventListener("resize", scheduleReveal);
  viewport?.addEventListener("scroll", scheduleReveal);
  reducedMotion.addEventListener("change", scheduleReveal);
  new ResizeObserver(scheduleReveal).observe(footer);
  scheduleReveal();
})();
