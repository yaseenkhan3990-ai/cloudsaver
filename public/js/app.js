const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const preciseMoney = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const plain = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

const form = document.querySelector("[data-estimator-form]");
const aiForm = document.querySelector("[data-ai-form]");
const statusPill = document.querySelector("[data-live-status]");
const aiStatus = document.querySelector("[data-ai-status]");
const aiSummary = document.querySelector("[data-ai-summary]");
const aiConfidence = document.querySelector("[data-ai-confidence]");
const aiMonthly = document.querySelector("[data-ai-monthly]");
const aiAnnual = document.querySelector("[data-ai-annual]");
const aiRisk = document.querySelector("[data-ai-risk]");
const aiBullets = document.querySelector("[data-ai-bullets]");
const aiActions = document.querySelector("[data-ai-actions]");
const aiAssumptions = document.querySelector("[data-ai-assumptions]");
const aiModel = document.querySelector("[data-ai-model]");
const drawerToggle = document.querySelector("[data-menu-toggle]");
const drawerClose = document.querySelector("[data-menu-close]");
const drawerBackdrop = document.querySelector("[data-drawer-backdrop]");
const drawer = document.querySelector("[data-mobile-drawer]");

const els = {
  heroMonthly: document.querySelector("[data-hero-monthly]"),
  heroAnnual: document.querySelector("[data-hero-annual]"),
  heroRps: document.querySelector("[data-hero-rps]"),
  heroAi: document.querySelector("[data-hero-ai]"),
  monthlyTotal: document.querySelector("[data-monthly-total]"),
  annualTotal: document.querySelector("[data-annual-total]"),
  perUser: document.querySelector("[data-per-user]"),
  currentTotal: document.querySelector("[data-current-total]"),
  deltaTotal: document.querySelector("[data-delta-total]"),
  requests: document.querySelector("[data-requests]"),
  outbound: document.querySelector("[data-outbound]"),
  resultLabel: document.querySelector("[data-result-label]"),
  resultSummary: document.querySelector("[data-result-summary]"),
  bars: document.querySelector("[data-category-bars]"),
  donut: document.querySelector("[data-donut-chart]"),
  donutTotal: document.querySelector("[data-donut-total]"),
  legend: document.querySelector("[data-legend-list]"),
  advisorHeadline: document.querySelector("[data-advisor-headline]"),
  advisorCopy: document.querySelector("[data-advisor-copy]"),
  advisorList: document.querySelector("[data-advisor-list]"),
  providerGrid: document.querySelector("[data-provider-grid]"),
  breakdownBody: document.querySelector("[data-breakdown-body]"),
  lineChart: document.querySelector("[data-line-chart]"),
  forecastPeak: document.querySelector("[data-forecast-peak]"),
  forecastBody: document.querySelector("[data-forecast-body]"),
  domainCost: document.querySelector("[data-domain-cost]"),
  secretsCost: document.querySelector("[data-secrets-cost]"),
  newServices: document.querySelector("[data-new-services]"),
  serviceSummary: document.querySelector("[data-service-summary]")
};

if (!prefersReducedMotion && window.gsap) {
  gsap.registerPlugin(ScrollTrigger);

  gsap.from(".topbar", {
    y: -18,
    opacity: 0,
    duration: 0.7,
    ease: "power3.out"
  });

  gsap.utils.toArray(".reveal").forEach((element) => {
    gsap.from(element, {
      y: 34,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out",
      scrollTrigger: {
        trigger: element,
        start: "top 84%"
      }
    });
  });

  gsap.from(".signal-card path", {
    strokeDasharray: 420,
    strokeDashoffset: 420,
    duration: 1.4,
    delay: 0.4,
    ease: "power2.out"
  });

  gsap.to(".signal-card", {
    y: -12,
    duration: 3.2,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut"
  });

  gsap.from(".mini-stack div", {
    y: 24,
    opacity: 0,
    stagger: 0.12,
    duration: 0.7,
    delay: 0.35,
    ease: "power3.out"
  });
}

setupDrawer();
setupLiveEstimator();
setupAiGenerator();

function setupDrawer() {
  const open = () => {
    document.body.classList.add("drawer-open");
    drawerToggle?.setAttribute("aria-expanded", "true");
    drawer?.setAttribute("aria-hidden", "false");
  };

  const close = () => {
    document.body.classList.remove("drawer-open");
    drawerToggle?.setAttribute("aria-expanded", "false");
    drawer?.setAttribute("aria-hidden", "true");
  };

  drawerToggle?.addEventListener("click", open);
  drawerClose?.addEventListener("click", close);
  drawerBackdrop?.addEventListener("click", close);
  drawer?.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
}

function setupLiveEstimator() {
  if (!form) return;

  let controller;
  const update = debounce(async () => {
    controller?.abort();
    controller = new AbortController();
    setStatus("Calculating...", "loading");

    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
        signal: controller.signal
      });

      if (!response.ok) throw new Error("Estimate request failed");

      const estimate = await response.json();
      renderEstimate(estimate);
      setStatus("Live estimate updated", "ready");
    } catch (error) {
      if (error.name === "AbortError") return;
      setStatus("Could not update live estimate", "error");
    }
  }, 280);

  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    update();
  });

  renderInitialVisuals();
  renderInitialForecast();
}

function setupAiGenerator() {
  if (!aiForm || !form) return;

  aiForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    await requestAiResponse();
  });
}

async function requestAiResponse() {
  if (!aiForm || !form) return;

  const prompt = String(new FormData(aiForm).get("prompt") || "").trim();
  const payload = {
    prompt,
    ...Object.fromEntries(new FormData(form).entries())
  };

  setAiStatus("Asking the model...", "loading");

  try {
    const response = await fetch("/api/ai-estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) throw new Error("AI request failed");

    const data = await response.json();
    renderAiResponse(data.ai, data.estimate);
    setAiStatus(data.ai?.source === "openai" ? "AI response ready" : "Using fallback guidance", "ready");
  } catch (error) {
    setAiStatus("AI request failed", "error");
  }
}

function renderEstimate(estimate) {
  const appName = form.elements.appName?.value || "your app";
  const aiRequests = Number(form.elements.aiRequests?.value || 0);

  animateText(els.monthlyTotal, `$${money.format(estimate.monthlyTotal)}`);
  animateText(els.heroMonthly, `$${money.format(estimate.monthlyTotal)}`);
  animateText(els.annualTotal, `$${money.format(estimate.annualTotal)}`);
  animateText(els.heroAnnual, `$${money.format(estimate.annualTotal)}`);
  animateText(els.perUser, `$${preciseMoney.format(estimate.perUser)}`);
  animateText(els.currentTotal, `$${money.format(estimate.currentProjected)}`);
  animateText(els.deltaTotal, `${estimate.deltaFromCurrent >= 0 ? "+" : "-"}$${money.format(Math.abs(estimate.deltaFromCurrent))}`);
  animateText(els.requests, `${plain.format(estimate.requestMillions)}M`);
  animateText(els.outbound, `${plain.format(estimate.outboundGb)} GB`);
  animateText(els.heroRps, `${plain.format(estimate.peakRps)} rps`);
  animateText(els.heroAi, money.format(aiRequests));

  if (els.resultLabel) els.resultLabel.textContent = "Live estimate";
  if (els.resultSummary) els.resultSummary.textContent = `per month for ${appName} on ${estimate.provider}`;

  renderCategories(estimate);
  renderAdvisor(estimate);
  renderProviders(estimate.providers);
  renderBreakdown(estimate.lineItems);
  renderForecast(estimate.forecast);
  renderOperations(estimate);
  pulseResults();
}

function renderCategories(estimate) {
  if (!els.bars || !els.donut || !els.legend) return;

  const total = Math.max(estimate.monthlyTotal, 1);
  const colors = ["#0f6b45", "#20a36b", "#1d2b24", "#c6b77d"];

  els.bars.innerHTML = estimate.categories.map((category) => {
    const width = Math.max(5, Math.min(100, (category.amount / total) * 100));
    return `
      <div class="bar-row">
        <span>${escapeHtml(category.label)}</span>
        <div class="bar-track"><i style="width:${width}%"></i></div>
        <b>$${money.format(category.amount)}</b>
      </div>
    `;
  }).join("");

  const percentages = estimate.categories.map((category) => (category.amount / total) * 100);
  els.donut.style.setProperty("--infra", percentages[0] || 0);
  els.donut.style.setProperty("--intel", percentages[1] || 0);
  els.donut.style.setProperty("--ops", percentages[2] || 0);
  els.donut.style.setProperty("--business", percentages[3] || 0);
  if (els.donutTotal) els.donutTotal.textContent = `$${money.format(estimate.monthlyTotal)}`;

  els.legend.innerHTML = estimate.categories.map((category, index) => `
    <div class="legend-item">
      <i class="legend-dot" style="--dot:${colors[index]}"></i>
      <span>${escapeHtml(category.label)}</span>
      <b>$${money.format(category.amount)}</b>
    </div>
  `).join("");

  if (!prefersReducedMotion && window.gsap) {
    gsap.fromTo(".bar-track i", { width: 0 }, { width: (index, target) => target.style.width, duration: 0.55, ease: "power2.out" });
  }
}

function renderAdvisor(estimate) {
  if (els.advisorHeadline) els.advisorHeadline.textContent = estimate.recommendation.headline;
  if (els.advisorCopy) {
    els.advisorCopy.textContent = `${estimate.provider} is useful when you want ${estimate.providerStrength}. The recommendation below is generated from your traffic, latency, availability, storage, and AI usage assumptions.`;
  }
  if (!els.advisorList) return;

  els.advisorList.innerHTML = estimate.recommendation.bullets.map((bullet) => `
    <article>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
      <span>${escapeHtml(bullet)}</span>
    </article>
  `).join("");
}

function renderProviders(providers) {
  if (!els.providerGrid) return;

  els.providerGrid.innerHTML = providers.map((provider, index) => `
    <article class="provider-card ${index === 0 ? "best" : ""}">
      <span>${index === 0 ? "Lowest estimate" : "Option"}</span>
      <h3>${escapeHtml(provider.label)}</h3>
      <strong>$${money.format(provider.total)}<small>/mo</small></strong>
      <p>${escapeHtml(provider.note)}</p>
    </article>
  `).join("");

  if (!prefersReducedMotion && window.gsap) {
    gsap.from(".provider-card", { y: 14, opacity: 0, stagger: 0.05, duration: 0.35, ease: "power2.out" });
  }
}

function renderBreakdown(lineItems) {
  if (!els.breakdownBody) return;

  els.breakdownBody.innerHTML = lineItems.map((line) => `
    <tr>
      <td>${escapeHtml(line.name)}</td>
      <td>${escapeHtml(line.description)}</td>
      <td>$${money.format(line.amount)}</td>
    </tr>
  `).join("");
}

function renderForecast(forecast) {
  if (!Array.isArray(forecast) || !forecast.length) return;

  if (els.forecastPeak) {
    const last = forecast[forecast.length - 1];
    els.forecastPeak.textContent = `$${money.format(last.monthly)}/mo`;
  }

  if (els.forecastBody) {
    els.forecastBody.innerHTML = forecast.map((point) => `
      <tr>
        <td>${escapeHtml(point.label)}</td>
        <td>${money.format(point.monthlyUsers)}</td>
        <td>$${money.format(point.monthly)}</td>
        <td>$${money.format(point.annualized)}</td>
        <td>$${money.format(point.cumulative)}</td>
      </tr>
    `).join("");
  }

  if (!els.lineChart) return;

  const monthlyLine = els.lineChart.querySelector(".monthly-line");
  const annualLine = els.lineChart.querySelector(".annual-line");
  const maxAnnual = Math.max(...forecast.map((point) => point.annualized), 1);
  const maxMonthly = Math.max(...forecast.map((point) => point.monthly), 1);
  const monthlyPoints = toChartPoints(forecast.map((point) => point.monthly), maxMonthly);
  const annualPoints = toChartPoints(forecast.map((point) => point.annualized), maxAnnual);

  if (monthlyLine) monthlyLine.setAttribute("points", monthlyPoints);
  if (annualLine) annualLine.setAttribute("points", annualPoints);

  if (!prefersReducedMotion && window.gsap) {
    gsap.fromTo([monthlyLine, annualLine], { strokeDasharray: 520, strokeDashoffset: 520 }, { strokeDashoffset: 0, duration: 0.7, ease: "power2.out" });
  }
}

function renderOperations(estimate) {
  const domain = estimate.lineItems.find((line) => line.name === "Domain, DNS, and email")?.amount || 0;
  const secrets = estimate.lineItems.find((line) => line.name === "Secret keys and credentials")?.amount || 0;
  const added = estimate.services?.added || [];

  animateText(els.domainCost, `$${money.format(domain)}/mo`);
  animateText(els.secretsCost, `$${money.format(secrets)}/mo`);
  animateText(els.newServices, String(added.length));
  if (els.serviceSummary) els.serviceSummary.textContent = added.length ? added.join(", ") : "No new services selected yet";
}

function renderAiResponse(ai, estimate) {
  if (!ai) return;

  if (aiModel && ai.model) aiModel.textContent = ai.model;
  if (aiSummary) aiSummary.textContent = ai.summary || "";
  if (aiConfidence) aiConfidence.textContent = ai.confidence || "—";
  if (aiMonthly && estimate) aiMonthly.textContent = `$${money.format(ai.monthlyBudget || estimate.monthlyTotal)}`;
  if (aiAnnual && estimate) aiAnnual.textContent = `$${money.format(ai.annualBudget || estimate.annualTotal)}`;
  if (aiRisk) aiRisk.textContent = ai.riskLevel || "—";
  if (aiBullets) {
    aiBullets.innerHTML = (ai.recommendationBullets || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("") || "<li>No bullets returned.</li>";
  }
  if (aiActions) {
    aiActions.innerHTML = (ai.optimizationActions || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("") || "<li>No actions returned.</li>";
  }
  if (aiAssumptions) {
    aiAssumptions.textContent = (ai.assumptions || []).join(" ") || "No assumptions returned.";
  }
}

function toChartPoints(values, maxValue) {
  const left = 20;
  const right = 340;
  const top = 24;
  const bottom = 150;
  const width = right - left;
  const height = bottom - top;
  const lastIndex = Math.max(values.length - 1, 1);

  return values.map((value, index) => {
    const x = left + (width * index) / lastIndex;
    const y = bottom - (Math.max(0, value) / maxValue) * height;
    return `${round(x, 2)},${round(y, 2)}`;
  }).join(" ");
}

function renderInitialVisuals() {
  const rows = [...document.querySelectorAll("[data-category-bars] .bar-row")];
  if (!rows.length || !els.legend) return;

  const categories = rows.map((row) => ({
    label: row.querySelector("span")?.textContent || "",
    amount: Number((row.querySelector("b")?.textContent || "0").replace(/[$,]/g, ""))
  }));
  const total = categories.reduce((sum, category) => sum + category.amount, 0);
  renderCategories({ categories, monthlyTotal: total });
}

function renderInitialForecast() {
  if (!els.forecastBody) return;

  const forecast = [...els.forecastBody.querySelectorAll("tr")].map((row, index) => {
    const cells = row.querySelectorAll("td");
    return {
      month: index + 1,
      label: cells[0]?.textContent || `M${index + 1}`,
      monthlyUsers: Number((cells[1]?.textContent || "0").replace(/[$,]/g, "")),
      monthly: Number((cells[2]?.textContent || "0").replace(/[$,]/g, "")),
      annualized: Number((cells[3]?.textContent || "0").replace(/[$,]/g, "")),
      cumulative: Number((cells[4]?.textContent || "0").replace(/[$,]/g, ""))
    };
  });

  renderForecast(forecast);
}

function setStatus(message, state) {
  if (!statusPill) return;
  statusPill.textContent = message;
  statusPill.classList.toggle("is-loading", state === "loading");
  statusPill.classList.toggle("is-error", state === "error");
}

function setAiStatus(message, state) {
  if (!aiStatus) return;
  aiStatus.textContent = message;
  aiStatus.classList.toggle("is-loading", state === "loading");
  aiStatus.classList.toggle("is-error", state === "error");
}

function pulseResults() {
  if (prefersReducedMotion || !window.gsap) return;
  gsap.fromTo(".results-panel", { scale: 0.992 }, { scale: 1, duration: 0.28, ease: "power2.out" });
  gsap.fromTo(".result-total", { boxShadow: "0 0 0 0 rgba(32, 163, 107, 0)" }, {
    boxShadow: "0 0 0 6px rgba(32, 163, 107, 0.12)",
    duration: 0.22,
    yoyo: true,
    repeat: 1
  });
}

function animateText(element, value) {
  if (!element) return;
  element.textContent = value;
  if (!prefersReducedMotion && window.gsap) {
    gsap.fromTo(element, { y: 6, opacity: 0.55 }, { y: 0, opacity: 1, duration: 0.22, ease: "power2.out" });
  }
}

function debounce(callback, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => callback(...args), delay);
  };
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function round(value, places) {
  const power = 10 ** places;
  return Math.round(value * power) / power;
}
