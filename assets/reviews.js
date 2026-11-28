(() => {
  const title = document.querySelector("#reviews-title");
  if (!title || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    gsap.fromTo(title, { "--reveal": 0 }, {
      "--reveal": 1,
      duration: .85,
      ease: "none",
      scrollTrigger: { trigger: title, start: "top 86%", once: true }
    });
  });
})();
