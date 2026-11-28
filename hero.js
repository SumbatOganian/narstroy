const hero = document.querySelector(".hero");
const heroStage = hero.querySelector(".hero__stage");
const scenes = [...hero.querySelectorAll(".scene")];
const video = hero.querySelector(".hero__video");
const action = hero.querySelector(".button--primary");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

const lastScene = scenes.length - 1;
const clamp = (value) => Math.min(1, Math.max(0, value));
const smoothstep = (value) => value * value * (3 - 2 * value);

let heroTop = 0;
let stageHeight = 0;
let travel = 0;
let progress = 0;
let videoOffset = 0;
let frame = 0;
let lastFrameTime = 0;
const previousFrames = [];

function scrollProgress(offset) {
  return travel > 0 ? clamp(offset / travel) * lastScene : 0;
}

function renderParallax(exitDistance) {
  // Offset part of the section's upward travel after the sticky stage is released.
  const nextOffset = Math.min(Math.max(exitDistance, 0), stageHeight) * .6;
  if (nextOffset === videoOffset) return;

  videoOffset = nextOffset;
  video.style.setProperty("--hero-video-offset", `${videoOffset}px`);
}

function renderScenes() {
  const current = Math.min(lastScene, Math.floor(progress + .54));

  scenes.forEach((scene, index) => {
    const distance = progress - index;
    // The outgoing title gets a head start. The next mask begins as it fades.
    const exit = index === lastScene ? 0 : smoothstep(clamp((distance - .12) / .4));
    const reveal = index === 0 ? 1 : clamp((distance + .6) / .55);
    const previous = previousFrames[index];

    if (previous?.exit !== exit) scene.style.setProperty("--exit", exit);
    if (previous?.reveal !== reveal) {
      scene.style.setProperty("--reveal", reveal);
      scene.classList.toggle("is-pending", reveal === 0);
      scene.classList.toggle("is-revealing", reveal > 0 && reveal < 1);
    }
    if (previous?.current !== current) scene.inert = index !== current;
    previousFrames[index] = { exit, reveal, current };
  });

  action.inert = current !== lastScene || previousFrames[lastScene].reveal < .78;
}

function tick(timestamp) {
  frame = 0;
  const offset = window.scrollY - heroTop;
  const target = scrollProgress(offset);
  const exitDistance = offset - travel;
  renderParallax(exitDistance);
  const elapsed = lastFrameTime ? Math.min(timestamp - lastFrameTime, 50) : 1000 / 60;
  const previousProgress = progress;
  const remaining = target - progress;

  // A short, time-based catch-up smooths wheel steps and follows direction changes.
  if (exitDistance > 0 || Math.abs(remaining) < .001) {
    progress = target;
    lastFrameTime = 0;
  } else {
    progress += remaining * (1 - Math.exp(-elapsed / 115));
    lastFrameTime = timestamp;
    frame = requestAnimationFrame(tick);
  }

  if (progress !== previousProgress) renderScenes();
}

function scheduleRender() {
  if (!reduceMotion.matches && !frame) frame = requestAnimationFrame(tick);
}

function measure() {
  if (!reduceMotion.matches) {
    const heroBounds = hero.getBoundingClientRect();
    heroTop = heroBounds.top + window.scrollY;
    stageHeight = heroStage.getBoundingClientRect().height;
    travel = heroBounds.height - stageHeight;
    const offset = window.scrollY - heroTop;
    renderParallax(offset - travel);
    progress = scrollProgress(offset);
    renderScenes();
  }
}

function applyMotionPreference() {
  const animated = !reduceMotion.matches;
  hero.classList.toggle("hero--scroll", animated);

  if (animated) {
    video.autoplay = true;
    video.play().catch(() => { /* The poster remains available if autoplay is blocked. */ });
  } else {
    video.autoplay = false;
    video.pause();
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrameTime = 0;
    videoOffset = 0;
    video.style.removeProperty("--hero-video-offset");
    previousFrames.length = 0;
    action.inert = false;

    scenes.forEach((scene) => {
      scene.inert = false;
      scene.classList.remove("is-pending", "is-revealing");
      scene.style.removeProperty("--reveal");
      scene.style.removeProperty("--exit");
    });
  }

  measure();
}

window.addEventListener("scroll", scheduleRender, { passive: true });
window.addEventListener("resize", measure);
reduceMotion.addEventListener("change", applyMotionPreference);
applyMotionPreference();
