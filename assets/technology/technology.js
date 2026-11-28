(() => {
  const section = document.querySelector("#technology");
  if (!section || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const stage = section.querySelector(".tech__stage");
  const screen = section.querySelector(".tech__screen");
  const film = section.querySelector(".tech__film");
  const still = section.querySelector(".tech__still");
  const scenes = [...section.querySelectorAll(".tech__scene")];
  const materials = [...section.querySelectorAll(".tech__material")];
  const sceneStarts = [14, 24, 34, 60, 81, 90];
  const materialStarts = [36, 44, 51];
  const stills = [[0, "poster"], [32, "film-layer"], [57, "perimeter"], [79, "mixture"],
    [136, "spread"], [171, "leveling"], [192, "finish"], [239, "result"]];
  const directory = "assets/technology/";
  const motion = gsap.matchMedia();
  const mobile = matchMedia("(max-width: 700px)");
  const mobileFilm = section.querySelector(".tech__mobile-film");
  mobile.addEventListener("change", () => mobileFilm.load());

  motion.add("(prefers-reduced-motion: no-preference) and (min-width: 701px) and (min-height: 470px)", () => {
    section.classList.add("tech--motion");
    const clock = { frame: 0 };
    const controller = new AbortController();
    let url, observer, started = false, disposed = false;
    let wanted = 0, requested = -1, fallbackTimer = 0;
    let previousStill = -1, previousScene = -1, previousMaterial = -1;

    function hideFilm() { film.classList.remove("is-ready"); }

    // Decode one seek at a time. A burst of wheel events replaces the pending target.
    function seek() {
      if (film.readyState < 1 || film.seeking || !film.src || film.error) return;
      if (requested !== wanted) {
        requested = wanted;
        film.currentTime = wanted / 24;
        if (!fallbackTimer) fallbackTimer = setTimeout(hideFilm, 350);
      }
    }

    function decoded() {
      clearTimeout(fallbackTimer);
      fallbackTimer = 0;
      if (Math.abs(film.currentTime * 24 - wanted) <= 2) film.classList.add("is-ready");
      seek();
    }

    async function preload() {
      if (started) return;
      started = true;
      for (const image of section.querySelectorAll("img[loading]")) image.loading = "eager";
      if (!film.canPlayType("video/mp4") || navigator.connection?.saveData) return;
      try {
        // A small local blob is seekable even on static servers without byte ranges.
        const response = await fetch(directory + "film.mp4", { signal: controller.signal });
        if (!response.ok) return;
        const blob = await response.blob();
        if (disposed) return;
        url = URL.createObjectURL(blob);
        film.src = url;
        film.preload = "auto";
        film.load();
      } catch { hideFilm(); }
    }

    function positionGuides() {
      // object-fit: cover and centered object-position, in source pixel coordinates.
      const width = screen.clientWidth, height = screen.clientHeight;
      const scale = Math.max(width / 1344, height / 768);
      const mobile = matchMedia("(max-aspect-ratio: 1/1), (max-width: 650px)").matches;
      const origin = stage.getBoundingClientRect();
      for (const guide of section.querySelectorAll(".tech__guide")) {
        const [sx, sy] = guide.dataset.point.split(" ").map(Number);
        const x = (width - 1344 * scale) / 2 + sx * scale;
        const y = (height - 768 * scale) / 2 + sy * scale;
        const caption = guide.previousElementSibling.querySelector("h3").getBoundingClientRect();
        const endX = mobile ? caption.left - origin.left : caption.right - origin.left + 12;
        const captionTop = caption.top - origin.top - Number(gsap.getProperty(guide.previousElementSibling, "y"));
        const endY = captionTop + (mobile ? -8 : caption.height / 2);
        guide.querySelector("path").setAttribute("d", `M${x},${y} L${endX + 24},${endY} H${endX}`);
        const dot = guide.querySelector("circle");
        dot.setAttribute("cx", x);
        dot.setAttribute("cy", y);
      }
    }

    function synchronize() {
      const time = timeline.time();
      const active = sceneStarts.findLastIndex(start => time >= start);
      const material = materialStarts.findLastIndex(start => time >= start);
      if (active !== previousScene) {
        scenes.forEach((s, i) => { s.inert = i !== active; });
        previousScene = active;
      }
      if (material !== previousMaterial) {
        materials.forEach((m, i) => { m.inert = i !== material; });
        previousMaterial = material;
      }
      wanted = Math.round(clock.frame);
      const nearest = stills.reduce((best, [frame], i) =>
        Math.abs(frame - wanted) < Math.abs(stills[best][0] - wanted) ? i : best, 0);
      if (nearest !== previousStill) {
        still.src = directory + stills[nearest][1] + ".webp";
        previousStill = nearest;
      }
      seek();
    }

    const timeline = gsap.timeline({ paused: true, defaults: { ease: "none" } });
    // The film ends at 100. The final 13 units inset the last frame.
    const cues = [[0, 0], [13, 0], [19, 32], [24, 32], [29, 57], [33, 57],
      [36, 79], [60, 79], [68, 136], [70, 148], [74, 163], [81, 182],
      [87, 201], [91, 229], [95, 242], [100, 242]];
    for (let i = 1; i < cues.length; i++) {
      const [at, frame] = cues[i];
      timeline.to(clock, { frame, duration: at - cues[i - 1][0] }, cues[i - 1][0]);
    }
    const insetFrame = () => getComputedStyle(screen).getPropertyValue("--tech-reveal-from").trim();
    const fullFrame = "inset(0% 0% 0% 0%)";
    const shade = screen.querySelector(".tech__shade");
    const frameTransition = { duration: 13, ease: "power2.inOut" };
    timeline.fromTo(screen, { clipPath: insetFrame }, { clipPath: fullFrame, ...frameTransition }, 0);
    timeline.fromTo(shade, { opacity: 0 }, { opacity: 1, duration: 3.5 }, 13);
    timeline.fromTo(screen, { clipPath: fullFrame },
      { clipPath: "inset(24px 40px 24px 40px)", ...frameTransition, immediateRender: false }, 100);
    timeline.to([shade, scenes.at(-1)], { autoAlpha: 0, duration: 3.5 }, 100);

    function revealTitle(title, start, duration) {
      timeline.fromTo(title, { "--reveal": 0 }, { "--reveal": 1, duration }, start);
    }

    scenes.forEach((scene, i) => {
      const start = sceneStarts[i];
      timeline.fromTo(scene, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.6 }, start);
      const exit = i === 3 ? 70 : (sceneStarts[i + 1] ?? Infinity);
      revealTitle(scene.querySelector(".tech__title"), start + .1, 3.75);
      const body = scene.querySelector(".tech__body, .tech__callout");
      const guide = scene.querySelector(".tech__guide");
      const annotationAt = i === 0 ? 18 : 28;
      if (body) timeline.fromTo(body, { autoAlpha: 0, y: 10 },
        { autoAlpha: 1, y: 0, duration: 2.1 }, guide ? annotationAt + .6 : start + 1.4);
      if (guide) {
        timeline.fromTo(guide.querySelector("circle"), { opacity: 0 }, { opacity: 1, duration: .6 }, annotationAt);
        timeline.fromTo(guide.querySelector("path"), { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 1.7 }, annotationAt);
      }
      if (Number.isFinite(exit)) timeline.to(scene, { autoAlpha: 0, duration: 1.5 }, exit - 1.5);
    });
    materials.forEach((material, i) => {
      const at = materialStarts[i];
      revealTitle(material.querySelector("h3"), at + .5, 1.8);
      timeline.fromTo(material, { autoAlpha: 0 }, { autoAlpha: 1, duration: .8 }, at);
      timeline.fromTo(material.querySelector(".tech__material-copy"), { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 1.8 }, at + .5);
      if (i < materials.length - 1) timeline.to(material, { autoAlpha: 0, duration: 1.3 }, materialStarts[i + 1] - 1.3);
    });
    timeline.eventCallback("onUpdate", synchronize);
    ScrollTrigger.create({
      trigger: section, start: "top 65%", end: "bottom bottom",
      animation: timeline, scrub: .16, invalidateOnRefresh: true, onRefresh: positionGuides
    });
    // Let the last frame follow the page more slowly as the sticky stage releases.
    gsap.fromTo(screen, { y: 0 }, {
      y: () => Math.min(230, stage.clientHeight * .3),
      ease: "none",
      scrollTrigger: {
        trigger: section, start: "bottom bottom", end: "bottom top",
        scrub: true, invalidateOnRefresh: true
      }
    });
    film.addEventListener("loadeddata", decoded, { signal: controller.signal });
    film.addEventListener("seeked", decoded, { signal: controller.signal });
    film.addEventListener("error", hideFilm, { signal: controller.signal });
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); preload(); }
      }, { rootMargin: "150% 0px" });
      observer.observe(section);
    } else preload();
    synchronize();
    positionGuides();
    return () => {
      disposed = true;
      controller.abort();
      observer?.disconnect();
      clearTimeout(fallbackTimer);
      hideFilm();
      film.removeAttribute("src");
      film.load();
      if (url) URL.revokeObjectURL(url);
      section.classList.remove("tech--motion");
      [...scenes, ...materials].forEach(el => { el.inert = false; });
    };
  });
})();
