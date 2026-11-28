{
  const quiz = document.querySelector(".quiz");
  const form = quiz.querySelector("#quote-form");
  const steps = [...form.querySelectorAll(".quiz__step")];
  const fields = form.elements;
  const count = form.querySelector(".quiz__count");
  const meter = form.querySelector(".quiz__meter");
  const error = form.querySelector(".quiz__error");
  const back = form.querySelector(".quiz__back");
  const submit = form.querySelector('button[type="submit"]');
  const submitLabel = submit.firstElementChild;
  const success = quiz.querySelector(".quiz__success");
  const canPreview = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const last = steps.length - 1;
  const pagesPreview = location.hostname.endsWith(".github.io");
  const previewCall = form.querySelector("[data-preview-call]");

  if (pagesPreview) {
    const contact = steps[last];
    contact.querySelector("legend").textContent = "Обсудим расчёт";
    contact.querySelector(".quiz__note").textContent = "Онлайн-отправка в превью недоступна. Позвоните, чтобы уточнить детали и получить расчёт.";
    fields.phone.closest("label").hidden = true;
    fields.phone.disabled = true;
  }
  let step = 0;
  let requestId;
  let activePreview;
  let pointerFrame = 0;

  function hidePreview() {
    if (!activePreview) return;
    activePreview.dataset.motion = "exit";
    activePreview = undefined;
  }

  function positionPreview(image, { clientX, clientY }) {
    const gap = 18;
    const edge = 8;
    const width = image.offsetWidth;
    const height = image.offsetHeight;
    const availableWidth = document.documentElement.clientWidth;
    const left = clientX + gap + width <= availableWidth - edge ? clientX + gap : clientX - gap - width;
    const top = clientY + gap + height <= innerHeight - edge ? clientY + gap : clientY - gap - height;
    const x = Math.max(edge, Math.min(left, availableWidth - width - edge));
    const y = Math.max(edge, Math.min(top, innerHeight - height - edge));
    image.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  quiz.querySelectorAll("[data-preview]").forEach((choice) => {
    const preview = document.createElement("div");
    preview.className = "quiz__preview";
    preview.setAttribute("aria-hidden", "true");
    const mask = document.createElement("div");
    mask.className = "quiz__preview-mask";
    const image = new Image();
    image.alt = "";
    image.src = choice.querySelector("img").src;
    mask.append(image);
    preview.append(mask);
    quiz.append(preview);

    choice.addEventListener("pointerenter", (event) => {
      if (!canPreview.matches || event.pointerType !== "mouse") return;
      hidePreview();
      positionPreview(preview, event);
      preview.dataset.motion = "enter";
      activePreview = preview;
    });

    choice.addEventListener("pointermove", (event) => {
      if (activePreview !== preview) return;
      cancelAnimationFrame(pointerFrame);
      pointerFrame = requestAnimationFrame(() => {
        if (activePreview === preview) positionPreview(preview, event);
      });
    });

    choice.addEventListener("pointerleave", () => {
      if (activePreview === preview) hidePreview();
    });

    mask.addEventListener("transitionend", (event) => {
      if (event.target === mask && event.propertyName === "transform" && preview.dataset.motion === "exit") {
        delete preview.dataset.motion;
      }
    });
  });

  window.addEventListener("scroll", hidePreview, { passive: true });
  canPreview.addEventListener("change", hidePreview);

  function showStep(index, focus = true) {
    hidePreview();
    step = index;
    steps.forEach((fieldset, i) => {
      fieldset.hidden = i !== step;
      fieldset.disabled = i !== step;
    });
    count.textContent = `Шаг ${step + 1} из ${steps.length}`;
    meter.value = step + 1;
    back.hidden = step === 0;
    submitLabel.textContent = step === last ? "Получить расчёт" : "Далее";
    submit.hidden = pagesPreview && step === last;
    previewCall.hidden = !submit.hidden;
    error.textContent = "";
    if (focus) steps[step].querySelector("legend").focus();
  }

  function rejectField(field, message) {
    field.setAttribute("aria-invalid", "true");
    error.textContent = message;
    field.focus();
    return false;
  }

  function phoneParts(value) {
    const digits = value.replace(/\D/g, "");
    const prefixLength = /^\s*\+7/.test(value) || /^[78]\d{10,}$/.test(digits) ? 1 : 0;
    return { digits: digits.slice(prefixLength), prefixLength };
  }

  function normalizedPhone(value) {
    if (!/^[+\d\s().-]+$/.test(value)) return "";
    const { digits } = phoneParts(value);
    return digits.length === 10 ? "+7" + digits : "";
  }

  function formatPhoneInput(event) {
    const field = event.currentTarget;
    const value = field.value;
    const { digits: nationalDigits, prefixLength } = phoneParts(value);
    const digits = nationalDigits.slice(0, 10);

    if (!digits) {
      if (value !== "+" && value !== "+7") field.value = "";
      return;
    }

    const digitsBeforeCaret = value.slice(0, field.selectionStart).replace(/\D/g, "").length;
    const caretDigit = Math.max(0, Math.min(digitsBeforeCaret - prefixLength, digits.length));
    const formatted = "+7 (" + digits.slice(0, 3)
      + (digits.length > 3 ? ") " + digits.slice(3, 6) : "")
      + (digits.length > 6 ? "-" + digits.slice(6, 8) : "")
      + (digits.length > 8 ? "-" + digits.slice(8) : "");

    if (formatted === value) return;
    field.value = formatted;
    const digitPositions = [...formatted.matchAll(/\d/g)];
    const caret = caretDigit === 0 ? 4 : digitPositions[caretDigit].index + 1;
    field.setSelectionRange(caret, caret);
  }

  fields.phone.addEventListener("beforeinput", (event) => {
    const field = event.currentTarget;
    if (field.value.startsWith("+7 (") && field.selectionEnd <= 2) {
      event.preventDefault();
      field.setSelectionRange(4, 4);
      return;
    }
    const adding = event.inputType === "insertText" || event.inputType === "insertFromPaste";
    if (adding && field.selectionStart === field.selectionEnd && normalizedPhone(field.value)) {
      event.preventDefault();
    }
  });
  fields.phone.addEventListener("input", formatPhoneInput);

  function validateStep() {
    switch (step) {
      case 0:
        return Boolean(fields.property.value) || rejectField(fields.property[0], "Выберите тип объекта.");
      case 1:
        if (fields.address.value.trim().length < 3) return rejectField(fields.address, "Укажите адрес объекта.");
        if (!/^\d+(?:[.,]\d{1,2})?$/.test(fields.area.value.trim()) || Number(fields.area.value.replace(",", ".")) <= 0) {
          return rejectField(fields.area, "Укажите площадь числом больше нуля.");
        }
        return true;
      case 2:
        return Boolean(fields.start.value) || rejectField(fields.start[0], "Выберите, когда планируете начать.");
      default:
        return Boolean(normalizedPhone(fields.phone.value.trim())) || rejectField(fields.phone, "Введите российский номер телефона, например +7 900 123-45-67.");
    }
  }

  back.addEventListener("click", () => showStep(step - 1));

  form.addEventListener("input", () => {
    requestId = undefined;
    error.textContent = "";
    steps[step].querySelectorAll("[aria-invalid]").forEach((field) => field.removeAttribute("aria-invalid"));
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.hidden || submit.disabled || !validateStep()) return;
    if (step < last) {
      showStep(step + 1);
      return;
    }

    try {
      requestId ??= crypto.randomUUID();
      const data = {
        id: requestId,
        property: fields.property.value,
        address: fields.address.value.trim(),
        area: fields.area.value.trim().replace(",", "."),
        start: fields.start.value,
        phone: normalizedPhone(fields.phone.value.trim()),
      };

      submit.disabled = true;
      back.disabled = true;
      steps[last].disabled = true;
      submitLabel.textContent = "Отправляем…";

      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok || (await response.json()).saved !== true) throw new Error("Quote was not saved");

      form.hidden = true;
      success.hidden = false;
      success.querySelector("h3").focus();
    } catch {
      error.textContent = "Не удалось отправить заявку. Попробуйте ещё раз.";
    } finally {
      submit.disabled = false;
      back.disabled = false;
      steps[last].disabled = false;
      submitLabel.textContent = "Получить расчёт";
    }
  });

  success.querySelector(".quiz__restart").addEventListener("click", () => {
    form.reset();
    requestId = undefined;
    success.hidden = true;
    form.hidden = false;
    showStep(0);
  });

  form.hidden = false;
  showStep(0, false);
}
