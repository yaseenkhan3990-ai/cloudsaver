const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";

const DEFAULT_MODEL = process.env.OPENAI_MODEL || "gpt-5.5";

async function generateAiEstimate({ form, estimate, userPrompt }) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return fallbackAiEstimate(estimate, "Add OPENAI_API_KEY in .env to enable live AI-generated advice.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(OPENAI_RESPONSES_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        reasoning: { effort: "low" },
        instructions: buildInstructions(),
        input: buildPrompt({ form, estimate, userPrompt })
      }),
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message = data.error?.message || `OpenAI request failed with ${response.status}`;
      return fallbackAiEstimate(estimate, message);
    }

    const text = extractText(data);
    const parsed = parseJson(text);
    return normalizeAiResponse(parsed || { summary: text }, DEFAULT_MODEL);
  } catch (error) {
    const message = error.name === "AbortError"
      ? "The AI request timed out. Try again with a shorter prompt."
      : error.message;
    return fallbackAiEstimate(estimate, message);
  } finally {
    clearTimeout(timeout);
  }
}

function buildInstructions() {
  return [
    "You are CloudSaver, a senior cloud infrastructure cost advisor for startups.",
    "Use the provided deterministic estimate as the source of truth for numbers.",
    "Do not invent official cloud prices. Explain that figures are planning estimates unless live billing exports are provided.",
    "Return only valid JSON with keys: summary, confidence, monthlyBudget, annualBudget, riskLevel, recommendationBullets, optimizationActions, assumptions.",
    "Keep the language clear, specific, and founder-friendly."
  ].join(" ");
}

function buildPrompt({ form, estimate, userPrompt }) {
  const safePrompt = String(userPrompt || "").slice(0, 1200);
  return JSON.stringify({
    userPrompt: safePrompt || "Review this startup cloud estimate and generate practical cost guidance.",
    startupInputs: form,
    deterministicEstimate: {
      provider: estimate.provider,
      monthlyTotal: estimate.monthlyTotal,
      annualTotal: estimate.annualTotal,
      perUser: estimate.perUser,
      currentProjected: estimate.currentProjected,
      deltaFromCurrent: estimate.deltaFromCurrent,
      requestMillions: estimate.requestMillions,
      peakRps: estimate.peakRps,
      outboundGb: estimate.outboundGb,
      services: estimate.services,
      lineItems: estimate.lineItems,
      providerComparison: estimate.providers,
      forecast: estimate.forecast
    }
  });
}

function extractText(data) {
  if (typeof data.output_text === "string") return data.output_text;

  return (data.output || [])
    .flatMap((item) => item.content || [])
    .map((content) => content.text || "")
    .join("\n")
    .trim();
}

function parseJson(text) {
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch (_error) {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch (_nestedError) {
      return null;
    }
  }
}

function normalizeAiResponse(raw, model) {
  const bullets = Array.isArray(raw.recommendationBullets) ? raw.recommendationBullets : [];
  const actions = Array.isArray(raw.optimizationActions) ? raw.optimizationActions : [];
  const assumptions = Array.isArray(raw.assumptions) ? raw.assumptions : [];

  return {
    source: "openai",
    model,
    summary: String(raw.summary || "AI analysis generated from the estimate inputs.").slice(0, 900),
    confidence: String(raw.confidence || "medium"),
    monthlyBudget: Number(raw.monthlyBudget) || 0,
    annualBudget: Number(raw.annualBudget) || 0,
    riskLevel: String(raw.riskLevel || "medium"),
    recommendationBullets: bullets.slice(0, 6).map((item) => String(item).slice(0, 260)),
    optimizationActions: actions.slice(0, 6).map((item) => String(item).slice(0, 260)),
    assumptions: assumptions.slice(0, 5).map((item) => String(item).slice(0, 260))
  };
}

function fallbackAiEstimate(estimate, reason) {
  return {
    source: "fallback",
    model: DEFAULT_MODEL,
    summary: `AI response unavailable: ${reason}`,
    confidence: "local estimate only",
    monthlyBudget: estimate.monthlyTotal,
    annualBudget: estimate.annualTotal,
    riskLevel: estimate.deltaFromCurrent > estimate.currentProjected * 0.8 ? "high" : "medium",
    recommendationBullets: estimate.recommendation?.bullets || [],
    optimizationActions: [
      "Connect OPENAI_API_KEY to generate model-written guidance from the same estimate payload.",
      "Use the provider comparison and line-item breakdown to validate obvious cost drivers.",
      "Review AI API usage, idle databases, logs, and storage growth before scaling commitments."
    ],
    assumptions: estimate.assumptions || []
  };
}

module.exports = {
  generateAiEstimate
};
