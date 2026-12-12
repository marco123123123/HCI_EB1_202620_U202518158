document.addEventListener("DOMContentLoaded", () => {
  initAccessibility();
  initConnectionBanner();
  initTransportista();
  initEmpresa();
  initConductor();
});

/* =========================================================
   Accesibilidad: Alto contraste (◐) y Texto grande (A+)
   ========================================================= */
function initAccessibility() {
  const btnContrast = document.getElementById("btn-contrast");
  const btnFont = document.getElementById("btn-font");

  const contrastSaved = localStorage.getItem("pp_conecta_contrast") === "true";
  const fontSaved = localStorage.getItem("pp_conecta_large_text") === "true";

  if (contrastSaved) {
    document.body.classList.add("high-contrast");
    if (btnContrast) btnContrast.setAttribute("aria-pressed", "true");
  }

  if (fontSaved) {
    document.documentElement.classList.add("large-text");
    if (btnFont) btnFont.setAttribute("aria-pressed", "true");
  }

  if (btnContrast) {
    btnContrast.addEventListener("click", () => {
      const active = document.body.classList.toggle("high-contrast");
      btnContrast.setAttribute("aria-pressed", String(active));
      localStorage.setItem("pp_conecta_contrast", String(active));
      toast(active ? "Alto contraste activado" : "Alto contraste desactivado");
    });
  }

  if (btnFont) {
    btnFont.addEventListener("click", () => {
      const active = document.documentElement.classList.toggle("large-text");
      btnFont.setAttribute("aria-pressed", String(active));
      localStorage.setItem("pp_conecta_large_text", String(active));
      toast(active ? "Texto grande activado" : "Texto grande desactivado");
    });
  }
}

/* =========================================================
   Toast accesible con role="status"
   ========================================================= */
function toast(message) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  container.innerHTML = "";
  const el = document.createElement("div");
  el.className = "toast-message";
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.textContent = message;
  container.appendChild(el);

  requestAnimationFrame(() => {
    el.classList.add("show");
  });

  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, 220);
  }, 3000);
}

/* =========================================================
   Detección de conexión (navigator.onLine)
   ========================================================= */
function initConnectionBanner() {
  const offlineBanner = document.getElementById("offline-banner");
  if (!offlineBanner) return;

  function updateStatus() {
    if (navigator.onLine === false) {
      offlineBanner.classList.remove("hidden");
    } else {
      offlineBanner.classList.add("hidden");
    }
  }

  updateStatus();
  window.addEventListener("online", updateStatus);
  window.addEventListener("offline", updateStatus);
}

/* =========================================================
   Transportista: Voz IA, Estaciones y Acciones de Ruta
   ========================================================= */
function initTransportista() {
  const btnTalk = document.getElementById("btn-talk");
  if (!btnTalk) return;

  const understoodEl = document.getElementById("voice-understood");
  const suggestionBox = document.getElementById("voice-suggestion");
  const btnUse = document.getElementById("btn-use-suggestion");
  const btnOther = document.getElementById("btn-other-options");
  const btnDismiss = document.getElementById("btn-dismiss-suggestion");

  const fuelFilter = document.getElementById("fuel-filter");
  const stationsTable = document.getElementById("stations-table");

  const btnSaveRoute = document.getElementById("btn-save-route");
  const btnPriceAlert = document.getElementById("btn-price-alert");
  const btnGoCheapest = document.getElementById("btn-go-cheapest");

  let stepTimer = null;
  let revealTimer = null;

  btnTalk.addEventListener("click", () => {
    clearTimeout(stepTimer);
    clearTimeout(revealTimer);

    btnTalk.disabled = true;
    btnTalk.textContent = "Escuchando… 🔴";
    understoodEl.classList.add("hidden");
    suggestionBox.classList.add("hidden");

    stepTimer = setTimeout(() => {
      understoodEl.textContent = "Entendí: ¿Dónde está más barato el diésel en 100 km?";
      understoodEl.classList.remove("hidden");

      revealTimer = setTimeout(() => {
        suggestionBox.classList.remove("hidden");
        btnTalk.disabled = false;
        btnTalk.textContent = "🎙️ Mantén para hablar";
      }, 650);
    }, 1000);
  });

  btnUse.addEventListener("click", () => {
    toast("Navegación iniciada");
  });

  btnOther.addEventListener("click", () => {
    const barrancaRow = stationsTable
      ? stationsTable.querySelector('tr[data-station="Barranca"]')
      : null;
    if (barrancaRow) {
      stationsTable.querySelectorAll("tr").forEach((r) => r.classList.remove("highlighted-row"));
      barrancaRow.classList.add("highlighted-row");
      barrancaRow.scrollIntoView({ behavior: "smooth", block: "center" });
      barrancaRow.focus();
    }
  });

  btnDismiss.addEventListener("click", () => {
    suggestionBox.classList.add("hidden");
    understoodEl.classList.add("hidden");
  });

  if (fuelFilter && stationsTable) {
    const deltas = {
      "Diésel B5": 0,
      "Diésel B5 S-50": 0.35,
      "Gasohol 90": 0.45
    };

    fuelFilter.addEventListener("change", () => {
      const delta = deltas[fuelFilter.value] ?? 0;
      stationsTable.querySelectorAll("td[data-price-base]").forEach((td) => {
        const base = parseFloat(td.dataset.priceBase);
        td.textContent = (base + delta).toFixed(2);
      });
      toast(`Mostrando precios referenciales para ${fuelFilter.value}`);
    });
  }

  btnSaveRoute.addEventListener("click", () => {
    toast("Ruta Lima → Trujillo guardada");
  });

  btnPriceAlert.addEventListener("click", () => {
    toast("Alerta de precio activada para Diésel B5");
  });

  btnGoCheapest.addEventListener("click", () => {
    toast("Ruta trazada a Barranca (km 78 · S/ 15.75/gal)");
  });
}

/* =========================================================
   Empresa: Previsión IA, Cotización en Vivo y Pedidos
   ========================================================= */
function initEmpresa() {
  const form = document.getElementById("order-form");
  if (!form) return;

  const btnPrepare = document.getElementById("btn-prepare-order");
  const btnIgnore = document.getElementById("btn-ignore-forecast");
  const forecastCard = btnPrepare ? btnPrepare.closest(".ia-dashed-card") : null;

  const productSelect = document.getElementById("order-product");
  const volumeInput = document.getElementById("order-volume");
  const dateInput = document.getElementById("order-date");
  const volumeError = document.getElementById("volume-error");

  const subtotalEl = document.getElementById("quote-subtotal");
  const freightEl = document.getElementById("quote-freight");
  const totalEl = document.getElementById("quote-total");

  const btnDraft = document.getElementById("btn-save-draft");
  const btnSubmit = document.getElementById("btn-submit-order");
  const ordersTbody = document.getElementById("orders-tbody");

  function formatSoles(amount) {
    return `S/ ${amount.toFixed(2)}`;
  }

  function updateQuote() {
    const vol = parseFloat(volumeInput.value);
    if (!Number.isFinite(vol) || vol <= 0) {
      subtotalEl.textContent = "S/ 0.00";
      freightEl.textContent = "S/ 0.00";
      totalEl.textContent = "S/ 0.00";
      return;
    }

    const subtotal = vol * 14.2;
    const freight = vol < 3000 ? 350 : 0;
    const total = subtotal + freight;

    subtotalEl.textContent = formatSoles(subtotal);
    freightEl.textContent = formatSoles(freight);
    totalEl.textContent = formatSoles(total);
  }

  function validateVolume() {
    const vol = parseFloat(volumeInput.value);
    if (!Number.isFinite(vol) || vol < 1000) {
      volumeError.classList.remove("hidden");
      return false;
    }
    volumeError.classList.add("hidden");
    return true;
  }

  volumeInput.addEventListener("input", () => {
    updateQuote();
    if (volumeInput.value !== "") {
      validateVolume();
    } else {
      volumeError.classList.add("hidden");
    }
  });

  if (btnPrepare) {
    btnPrepare.addEventListener("click", () => {
      const fourDaysAhead = new Date();
      fourDaysAhead.setDate(fourDaysAhead.getDate() + 4);
      const isoDate = fourDaysAhead.toISOString().split("T")[0];

      productSelect.value = "Diésel";
      volumeInput.value = "5000";
      dateInput.value = isoDate;
      volumeError.classList.add("hidden");
      updateQuote();

      btnSubmit.disabled = false;
      btnSubmit.textContent = "Enviar solicitud";

      toast("Pedido preparado (5000 gal a 4 días). Revisa y edita antes de enviar.");
      form.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  if (btnIgnore && forecastCard) {
    btnIgnore.addEventListener("click", () => {
      forecastCard.classList.add("hidden");
      toast("Previsión ocultada por ahora");
    });
  }

  if (btnDraft) {
    btnDraft.addEventListener("click", () => {
      toast("Borrador guardado");
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const okVol = validateVolume();
    if (!okVol) {
      volumeInput.focus();
      return;
    }

    const vol = Math.round(parseFloat(volumeInput.value));
    const prod = productSelect.value;

    btnSubmit.disabled = true;
    btnSubmit.textContent = "Enviando…";

    setTimeout(() => {
      btnSubmit.textContent = "Enviar solicitud";
      btnSubmit.disabled = false;

      if (ordersTbody) {
        const newRow = document.createElement("tr");
        newRow.innerHTML = `
          <td>P-1045</td>
          <td>${prod}</td>
          <td>${vol} gal</td>
          <td><span class="status-text status-transit">En revisión</span></td>
        `;
        ordersTbody.prepend(newRow);
      }

      toast("✅ Solicitud P-1045 registrada · Estado: En revisión");
    }, 800);
  });

  document.querySelectorAll(".upload-doc-link").forEach((link) => {
    link.addEventListener("click", () => {
      toast("Completa tu solicitud para adjuntar documentación requerida");
    });
  });
}

/* =========================================================
   Conductor: Recomendador de Combustible
   ========================================================= */
function initConductor() {
  const advisorForm = document.getElementById("advisor-form");
  if (!advisorForm) return;

  const brandSelect = document.getElementById("car-brand");
  const modelInput = document.getElementById("car-model");
  const yearSelect = document.getElementById("car-year");
  const errorEl = document.getElementById("advisor-error");
  const btnRecommend = document.getElementById("btn-recommend");

  const analyzingEl = document.getElementById("advisor-analyzing");
  const resultBox = document.getElementById("advisor-result");
  const summaryEl = document.getElementById("advisor-summary");

  const btnWhereRefuel = document.getElementById("btn-where-refuel");
  const btnChooseOther = document.getElementById("btn-choose-other");
  const btnNotMatching = document.getElementById("btn-not-matching");

  advisorForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const brand = brandSelect.value.trim();
    const model = modelInput.value.trim();
    const year = yearSelect.value.trim();

    if (!brand || !model || !year) {
      errorEl.textContent = "Por favor completa marca, modelo y año para darte una recomendación.";
      errorEl.classList.remove("hidden");
      resultBox.classList.add("hidden");
      return;
    }

    errorEl.classList.add("hidden");
    resultBox.classList.add("hidden");
    analyzingEl.classList.remove("hidden");
    btnRecommend.disabled = true;

    setTimeout(() => {
      analyzingEl.classList.add("hidden");
      btnRecommend.disabled = false;

      const isTurbo = /turbo|gdi|n\s*line|gt/i.test(model);
      const fuel = isTurbo ? "Gasohol 95" : "Gasohol 90";
      const reason = isTurbo
        ? "los motores turbo/inyección directa exigen mayor resistencia a la detonación bajo carga"
        : "el fabricante recomienda octanaje 90 o más; usar 95 cuesta más sin beneficio";

      summaryEl.textContent = `Tu ${brand} ${model}: ${fuel}. Por qué: ${reason}. Confianza: alta · Fuente: manual del fabricante`;
      resultBox.classList.remove("hidden");
    }, 900);
  });

  btnWhereRefuel.addEventListener("click", () => {
    toast("Mostrando estaciones cercanas en tu zona");
  });

  btnChooseOther.addEventListener("click", () => {
    resultBox.classList.add("hidden");
    modelInput.value = "";
    brandSelect.focus();
  });

  btnNotMatching.addEventListener("click", () => {
    toast("Gracias por avisar. Revisa siempre la tapa o manual de tu vehículo.");
  });
}