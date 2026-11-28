const benefits = document.querySelector(".benefits");
const benefitsStage = benefits.querySelector(".benefits__stage");
const benefitChapters = [...benefits.querySelectorAll(".benefits__chapter")];
const benefitsMotion = matchMedia("(prefers-reduced-motion: no-preference)");
const finalBenefit = benefitChapters.length - 1;
const boundBenefit = (value) => Math.min(1, Math.max(0, value));
const easeBenefit = (value) => value * value * (3 - 2 * value);

let benefitsFrame = 0;
let previousBenefitProgress = -1;
let activeBenefit = -1;

function benefitsTravel() {
  return benefits.offsetHeight - benefitsStage.offsetHeight;
}

function drawBenefits() {
  benefitsFrame = 0;
  if (!benefitsMotion.matches) return;

  const travel = benefitsTravel();
  const progress = travel > 0
    ? boundBenefit(-benefits.getBoundingClientRect().top / travel) * finalBenefit
    : 0;
  if (progress === previousBenefitProgress) return;
  previousBenefitProgress = progress;

  const current = Math.min(finalBenefit, Math.floor(progress + .54));
  if (current !== activeBenefit) {
    benefitChapters.forEach((chapter, index) => {
      chapter.inert = index !== current;
    });
    activeBenefit = current;
  }

  benefitChapters.forEach((chapter, index) => {
    const offset = progress - index;
    // New photographs rise into the frame over the previous stationary photograph.
    const photo = index === 0 ? 1 : easeBenefit(boundBenefit((offset + .67) / .56));
    const enter = index === 0 ? 1 : easeBenefit(boundBenefit((offset + .52) / .31));
    const exit = index === finalBenefit ? 0 : easeBenefit(boundBenefit((offset - .22) / .29));

    chapter.style.setProperty("--photo-y", `${(1 - photo) * 100}%`);
    chapter.style.setProperty("--chapter-opacity", enter * (1 - exit));
    chapter.style.setProperty("--chapter-y", `${(1 - enter) * 15 - exit * 21}px`);
  });
}

function scheduleBenefits() {
  if (benefitsMotion.matches && !benefitsFrame) benefitsFrame = requestAnimationFrame(drawBenefits);
}

function applyBenefitsMotion() {
  const moving = benefitsMotion.matches;
  benefits.classList.toggle("benefits--scroll", moving);

  if (moving) {
    previousBenefitProgress = -1;
    activeBenefit = -1;
    drawBenefits();
  } else {
    cancelAnimationFrame(benefitsFrame);
    benefitsFrame = 0;
    benefitChapters.forEach((chapter) => { chapter.inert = false; });
  }
}

benefits.style.setProperty("--benefit-count", benefitChapters.length);
window.addEventListener("scroll", scheduleBenefits, { passive: true });
window.addEventListener("resize", scheduleBenefits);
benefitsMotion.addEventListener("change", applyBenefitsMotion);
applyBenefitsMotion();
