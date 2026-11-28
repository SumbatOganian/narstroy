{
  const work = document.querySelector(".work");
  const stage = work.querySelector(".work__stage");
  const scenes = [...work.querySelectorAll(".work__case")];
  const names = scenes.map((scene) => scene.querySelector("h3").textContent);
  const panels = scenes.map((scene) => [...scene.querySelectorAll(".work__panel")]);
  const card = work.querySelector(".work__card");
  const type = card.querySelector(".work__type");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const stacked = matchMedia("(max-width: 700px)");
  const last = scenes.length - 1;
  const parallax = .46;
  let frame = 0;
  let visible = new Set();
  let active = -1;
  let previousProgress = -1;

  const clamp = (value) => Math.min(1, Math.max(0, value));

  function draw() {
    frame = 0;
    const bounds = work.getBoundingClientRect();
    const distance = bounds.height - stage.offsetHeight;
    const progress = distance > 0 ? clamp(-bounds.top / distance) * last : 0;
    if (progress === previousProgress) return;
    previousProgress = progress;
    const horizontal = stacked.matches;
    const axis = horizontal ? "X" : "Y";
    const first = Math.floor(progress);
    const second = Math.min(first + 1, last);
    // Use part of each interval as a still frame while native scrolling continues.
    const phase = clamp((progress - first - .12) / .76);
    const slide = phase * phase * (3 - 2 * phase);
    const focus = slide >= .5 ? second : first;
    const upcoming = new Set([first, second]);

    for (const index of visible) {
      if (!upcoming.has(index)) scenes[index].classList.remove("is-in-frame");
    }
    for (const index of upcoming) {
      const scene = scenes[index];
      if (!visible.has(index)) scene.classList.add("is-in-frame");
      const offset = (index - first - slide) * 100;
      panels[index].forEach((panel, side) => {
        const travel = (side === 0 ? offset : -offset) * (horizontal ? -1 : 1);
        panel.style.transform = `translate${axis}(${travel}%)`;
        // Counter-move the photo inside the clipping panel so it follows more slowly.
        panel.firstElementChild.style.transform = `translate${axis}(${-travel * parallax}%)`;
      });
    }
    visible = upcoming;

    if (focus !== active) {
      if (active >= 0) scenes[active].inert = true;
      active = focus;
      scenes[active].inert = false;
      type.textContent = names[active];
    }

    card.style.setProperty("--work-label-opacity", Math.min(1, Math.abs(slide - .5) * 4 + .25));
  }

  function queueDraw() {
    if (!reduceMotion.matches && !frame) frame = requestAnimationFrame(draw);
  }

  function applyMotionPreference() {
    const enabled = !reduceMotion.matches;
    work.classList.toggle("work--scroll", enabled);
    card.hidden = !enabled;
    stage.tabIndex = enabled ? 0 : -1;
    cancelAnimationFrame(frame);
    frame = 0;
    active = -1;
    previousProgress = -1;

    scenes.forEach((scene) => { scene.inert = enabled; });
    if (enabled) {
      draw();
    } else {
      panels.flat().forEach((panel) => {
        panel.style.removeProperty("transform");
        panel.firstElementChild.style.removeProperty("transform");
      });
    }
  }

  work.style.setProperty("--work-count", scenes.length);
  window.addEventListener("scroll", queueDraw, { passive: true });
  window.addEventListener("resize", queueDraw);
  stacked.addEventListener("change", () => {
    previousProgress = -1;
    queueDraw();
  });
  reduceMotion.addEventListener("change", applyMotionPreference);
  applyMotionPreference();
}
