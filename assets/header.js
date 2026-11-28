(() => {
  const header = document.querySelector(".site-header");
  const nav = header.querySelector(".site-header__nav");
  const toggle = header.querySelector(".site-header__toggle");
  const brand = header.querySelector(".site-header__brand");
  const page = document.querySelectorAll("main, .site-footer");
  const compact = matchMedia("(max-width: 880px)");

  function setMenu(open) {
    const expanded = compact.matches && open;
    header.classList.toggle("site-header--open", expanded);
    document.documentElement.classList.toggle("menu-open", expanded);
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-label", expanded ? "Закрыть меню" : "Открыть меню");
    nav.inert = compact.matches && !expanded;
    page.forEach(element => { element.inert = expanded; });
    schedule();
  }

  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    setMenu(open);
    if (open) nav.querySelector("a").focus({ preventScroll: true });
  });
  nav.addEventListener("click", event => {
    if (!compact.matches || !event.target.closest("a")) return;
    setMenu(false);
    toggle.focus({ preventScroll: true });
  });
  brand.addEventListener("click", () => setMenu(false));
  compact.addEventListener("change", () => setMenu(false));
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !header.classList.contains("site-header--open")) return;
    setMenu(false);
    toggle.focus({ preventScroll: true });
  });

  const links = [brand, toggle, header.querySelector(".site-header__call"), ...nav.querySelectorAll("a")];
  const canvas = document.createElement("canvas");
  const size = 32;
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const imagePixels = new WeakMap();
  const mobileFilm = document.querySelector(".tech__mobile-film");
  const mobilePoster = new Image();
  mobilePoster.addEventListener("load", schedule);
  if (matchMedia("(max-width: 700px)").matches) mobilePoster.src = mobileFilm.poster;
  let frame = 0;

  function linear(value) {
    const channel = value / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  }

  function luminance(red, green, blue) {
    return .2126 * linear(red) + .7152 * linear(green) + .0722 * linear(blue);
  }

  function photoLuminance(image, x, y, display = image) {
    if (!context || !image.complete || !image.naturalWidth) return null;
    const previous = imagePixels.get(image);
    let pixels = previous?.source === image.currentSrc ? previous.pixels : null;
    if (!pixels) {
      try {
        context.drawImage(image, 0, 0, size, size);
        pixels = context.getImageData(0, 0, size, size).data;
        imagePixels.set(image, { source: image.currentSrc, pixels });
      } catch {
        return null;
      }
    }

    // The site's photographs use centered object-fit: cover.
    const rect = display.getBoundingClientRect();
    const scale = Math.max(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
    if (!scale) return null;
    const column = Math.floor(size * (.5 + (x - rect.left - rect.width / 2) / (image.naturalWidth * scale)));
    const row = Math.floor(size * (.5 + (y - rect.top - rect.height / 2) / (image.naturalHeight * scale)));
    const sample = Math.max(0, Math.min(size - 1, row)) * size + Math.max(0, Math.min(size - 1, column));
    return luminance(...pixels.subarray(sample * 4, sample * 4 + 3));
  }

  function surfaceLuminance(x, y) {
    for (const layer of document.elementsFromPoint(x, y)) {
      if (header.contains(layer)) continue;

      if (layer.matches(".tech__film, .tech__still, .tech__shade, .tech__screen")) {
        const screen = layer.closest(".tech__screen");
        const still = screen.querySelector(".tech__still");
        const shade = screen.querySelector(".tech__shade");
        const brightness = photoLuminance(still, x, y);
        const left = (x - screen.getBoundingClientRect().left) / screen.clientWidth;
        const opacity = Number(getComputedStyle(shade).opacity);
        return (brightness ?? .1) * (1 - opacity * Math.max(0, .78 - left));
      }

      if (layer === mobileFilm) {
        if (!mobilePoster.getAttribute("src")) mobilePoster.src = mobileFilm.poster;
        return photoLuminance(mobilePoster, x, y, mobileFilm) ?? .1;
      }

      if (layer instanceof HTMLImageElement) {
        const brightness = photoLuminance(layer, x, y);
        if (brightness !== null) return brightness;
      }

      const background = getComputedStyle(layer).backgroundColor.match(/[\d.]+/g);
      if (background?.length === 3 || Number(background?.[3]) === 1) {
        return luminance(...background.slice(0, 3).map(Number));
      }
    }
    return 0;
  }

  function render() {
    frame = 0;
    const active = compact.matches ? links.slice(0, 3) : links.filter(link => link !== toggle);
    const tones = active.map(link => {
      const { left, width, top, height } = link.getBoundingClientRect();
      const y = top + height / 2;
      const brightness = [.25, .5, .75]
        .map(offset => surfaceLuminance(left + width * offset, y))
        .sort((a, b) => a - b)[1];
      // Above this luminance black has the higher contrast ratio.
      return brightness > .179 ? "dark" : "light";
    });
    active.forEach((link, index) => {
      if (link.dataset.tone !== tones[index]) link.dataset.tone = tones[index];
    });
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("pageshow", schedule);
  window.addEventListener("load", schedule, true);
  document.fonts.ready.then(schedule);
  header.classList.add("site-header--enhanced");
  setMenu(false);
})();
