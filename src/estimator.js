const providerProfiles = {
  aws: {
    label: "AWS",
    computeUnit: 58,
    databaseUnit: 94,
    storageGb: 0.023,
    bandwidthGb: 0.09,
    cdnGb: 0.075,
    serverlessMillion: 0.23,
    managedServices: 54,
    aiMultiplier: 1,
    regionMultiplier: 1.05,
    strength: "best ecosystem depth and marketplace coverage"
  },
  gcp: {
    label: "Google Cloud",
    computeUnit: 53,
    databaseUnit: 88,
    storageGb: 0.021,
    bandwidthGb: 0.085,
    cdnGb: 0.065,
    serverlessMillion: 0.2,
    managedServices: 49,
    aiMultiplier: 0.92,
    regionMultiplier: 1,
    strength: "strong analytics, AI tooling, and global network performance"
  },
  azure: {
    label: "Azure",
    computeUnit: 56,
    databaseUnit: 91,
    storageGb: 0.024,
    bandwidthGb: 0.087,
    cdnGb: 0.07,
    serverlessMillion: 0.22,
    managedServices: 52,
    aiMultiplier: 0.98,
    regionMultiplier: 1.04,
    strength: "enterprise security, Microsoft integration, and compliance options"
  },
  startup: {
    label: "Lean startup stack",
    computeUnit: 29,
    databaseUnit: 45,
    storageGb: 0.018,
    bandwidthGb: 0.045,
    cdnGb: 0.035,
    serverlessMillion: 0.13,
    managedServices: 24,
    aiMultiplier: 1,
    regionMultiplier: 0.82,
    strength: "lowest burn using managed PaaS, object storage, and focused regions"
  }
};

const defaultInput = {
  appName: "LaunchOps",
  provider: "aws",
  region: "us",
  appType: "saas",
  currentMonthlyUsers: 8000,
  monthlyUsers: 25000,
  targetMonthlyUsers: 75000,
  requestsPerUser: 90,
  peakMultiplier: 3,
  growthMonths: 12,
  currentMonthlySpend: 950,
  latencyTarget: "balanced",
  availability: "standard",
  dataGb: 180,
  targetDataGb: 620,
  storageGb: 500,
  targetStorageGb: 1400,
  aiRequests: 120000,
  targetAiRequests: 420000,
  aiModel: "balanced",
  teamSize: 6,
  environments: 3,
  domainPlan: "standard",
  secretsPlan: "managed",
  supportPlan: "starter",
  observabilityLevel: "growth",
  currentServices: ["compute", "database", "storage", "domain"],
  futureServices: ["cdn", "ai", "secrets", "observability", "backups"]
};

const appComplexity = {
  landing: 0.55,
  marketplace: 1.25,
  saas: 1,
  realtime: 1.45,
  ai: 1.6
};

const latencyMultipliers = {
  relaxed: 0.82,
  balanced: 1,
  fast: 1.22,
  global: 1.48
};

const availabilityMultipliers = {
  basic: 0.74,
  standard: 1,
  high: 1.36,
  critical: 1.78
};

const aiModelCost = {
  light: 0.0012,
  balanced: 0.0048,
  advanced: 0.018,
  multimodal: 0.032
};

const domainCosts = {
  basic: 14,
  standard: 42,
  brand: 125
};

const secretsCosts = {
  env: 8,
  managed: 54,
  rotated: 180,
  compliance: 420
};

const supportCosts = {
  none: 0,
  starter: 95,
  growth: 380,
  premium: 1200
};

const observabilityCosts = {
  basic: 35,
  growth: 145,
  advanced: 420
};

const regionMultipliers = {
  us: 1,
  eu: 1.08,
  asia: 1.14,
  global: 1.28
};

const serviceCatalog = {
  compute: { label: "App compute", monthly: 0, multiplier: 1 },
  database: { label: "Database", monthly: 0, multiplier: 1 },
  storage: { label: "Storage", monthly: 0, multiplier: 1 },
  cdn: { label: "CDN", monthly: 0, multiplier: 1 },
  ai: { label: "AI APIs", monthly: 0, multiplier: 1 },
  domain: { label: "Domain and DNS", monthly: 0, multiplier: 1 },
  secrets: { label: "Secret keys", monthly: 0, multiplier: 1 },
  observability: { label: "Monitoring", monthly: 0, multiplier: 1 },
  backups: { label: "Backups", monthly: 0, multiplier: 1 },
  queue: { label: "Queues and jobs", monthly: 38, multiplier: 1.05 },
  cache: { label: "Cache", monthly: 52, multiplier: 1.07 },
  search: { label: "Search", monthly: 85, multiplier: 1.08 },
  email: { label: "Transactional email", monthly: 24, multiplier: 1.02 },
  waf: { label: "WAF and security", monthly: 72, multiplier: 1.06 }
};

function estimateCloudBudget(input) {
  const provider = providerProfiles[input.provider] || providerProfiles.aws;
  const complexity = appComplexity[input.appType] || 1;
  const latency = latencyMultipliers[input.latencyTarget] || 1;
  const availability = availabilityMultipliers[input.availability] || 1;
  const region = regionMultipliers[input.region] || 1;
  const selectedServices = normalizeServices(input);
  const serviceMultiplier = selectedServices.future.reduce((multiplier, service) => multiplier * (serviceCatalog[service]?.multiplier || 1), 1);
  const requests = input.monthlyUsers * input.requestsPerUser;
  const requestMillions = requests / 1000000;
  const peakRps = Math.max(1, Math.ceil((requests / 2592000) * input.peakMultiplier));
  const computeUnits = Math.max(1, Math.ceil((peakRps / 18) * complexity * latency * availability * serviceMultiplier));
  const envMultiplier = Math.max(1, input.environments) * 0.42 + 0.58;
  const outboundGb = Math.max(40, Math.round((requests * 0.085) / 1024));
  const dbUnits = Math.max(1, Math.ceil((input.dataGb / 180) * complexity * availability));
  const blendedRegion = provider.regionMultiplier * region;

  const compute = computeUnits * provider.computeUnit * envMultiplier * blendedRegion;
  const database = dbUnits * provider.databaseUnit * availability * blendedRegion;
  const storage = (input.storageGb + input.dataGb * 0.35) * provider.storageGb;
  const bandwidth = outboundGb * provider.bandwidthGb * latency;
  const cdn = outboundGb * 0.55 * provider.cdnGb * latency;
  const serverless = requestMillions * provider.serverlessMillion * complexity;
  const managed = provider.managedServices * complexity * availability;
  const aiApi = input.aiRequests * (aiModelCost[input.aiModel] || aiModelCost.balanced) * provider.aiMultiplier;
  const observability = observabilityCosts[input.observabilityLevel] || observabilityCosts.growth;
  const domain = domainCosts[input.domainPlan] || domainCosts.standard;
  const secrets = (secretsCosts[input.secretsPlan] || secretsCosts.managed) + Math.max(0, input.teamSize - 3) * 3.5;
  const support = supportCosts[input.supportPlan] || supportCosts.starter;
  const addOns = calculateServiceAddOns(selectedServices.future);
  const security = Math.max(45, (compute + database + managed) * 0.09);
  const backups = Math.max(18, (input.dataGb + input.storageGb) * 0.018 * availability);
  const contingency = (compute + database + storage + bandwidth + cdn + serverless + managed + aiApi + observability + domain + secrets + support + security + backups + addOns) * 0.12;

  const lineItems = [
    item("Compute and containers", compute, "VMs, containers, autoscaling, load balancing, staging and production capacity."),
    item("Managed database", database, "Primary database, failover headroom, read capacity, and connection pooling."),
    item("Object storage and volumes", storage, "Images, user uploads, logs, backups, and application file storage."),
    item("Bandwidth and data transfer", bandwidth, "Outbound traffic from APIs, app pages, images, and downloads."),
    item("CDN and edge cache", cdn, "Static asset acceleration and lower global latency."),
    item("Serverless and jobs", serverless, "Background tasks, scheduled jobs, queues, and event processing."),
    item("Managed platform services", managed, "Queues, secrets, cache, DNS, certificates, and service glue."),
    item("AI API usage", aiApi, "LLM calls, embeddings, summarization, advisor features, and AI workflow automation."),
    item("Monitoring and logs", observability, "Metrics, traces, logs, uptime checks, alerts, and dashboards."),
    item("Domain, DNS, and email", domain, "Domain renewal, DNS hosting, transactional email, and branded sender setup."),
    item("Secret keys and credentials", secrets, "Managed secrets, key rotation, environment variables, audit trails, and access policies."),
    item("Selected service add-ons", addOns, "Optional future services such as cache, search, queues, email, and WAF."),
    item("Support plan", support, "Provider support access and incident response coverage."),
    item("Security and compliance", security, "WAF rules, vulnerability scans, IAM hardening, secrets, and audit basics."),
    item("Backups and disaster recovery", backups, "Snapshots, retention, restore testing, and cross-zone safety."),
    item("Contingency buffer", contingency, "Budget reserve for usage spikes, retries, experiments, and pricing variance.")
  ];

  const monthlyTotal = roundMoney(lineItems.reduce((sum, current) => sum + current.amount, 0));
  const annualTotal = roundMoney(monthlyTotal * 12);
  const perUser = input.monthlyUsers ? roundMoney(monthlyTotal / input.monthlyUsers) : 0;
  const providers = input._skipComparison ? [] : compareProviders(input);
  const forecast = input._skipForecast ? [] : buildForecast(input);
  const currentProjected = input.currentMonthlySpend > 0 ? input.currentMonthlySpend : estimateWithoutComparison({
    ...input,
    monthlyUsers: input.currentMonthlyUsers,
    dataGb: Math.min(input.dataGb, input.targetDataGb || input.dataGb),
    storageGb: Math.min(input.storageGb, input.targetStorageGb || input.storageGb),
    aiRequests: Math.min(input.aiRequests, input.targetAiRequests || input.aiRequests)
  }).monthlyTotal;
  const deltaFromCurrent = roundMoney(monthlyTotal - currentProjected);

  return {
    provider: provider.label,
    providerStrength: provider.strength,
    monthlyTotal,
    annualTotal,
    perUser,
    currentProjected: roundMoney(currentProjected),
    deltaFromCurrent,
    requests,
    requestMillions: round(requestMillions, 2),
    peakRps,
    computeUnits,
    outboundGb,
    lineItems,
    categories: summarize(lineItems),
    providers,
    forecast,
    services: buildServiceSummary(selectedServices),
    recommendation: input._skipComparison
      ? { headline: "", bullets: [] }
      : buildRecommendation(input, provider, monthlyTotal, providers),
    assumptions: [
      "Prices are planning estimates, not official quotes.",
      "The model includes production plus selected extra environments.",
      "Traffic is averaged monthly with a peak multiplier for launch spikes.",
      "AI API costs are usage-based and can dominate the budget at scale.",
      "Domain, DNS, email, managed secrets, and key rotation are included when selected."
    ]
  };
}

function compareProviders(input) {
  return Object.keys(providerProfiles)
    .map((key) => {
      const next = estimateWithoutComparison({ ...input, provider: key });
      return {
        key,
        label: providerProfiles[key].label,
        total: next.monthlyTotal,
        annual: next.annualTotal,
        note: providerProfiles[key].strength
      };
    })
    .sort((a, b) => a.total - b.total);
}

function estimateWithoutComparison(input) {
  const result = estimateCloudBudget({ ...input, _skipComparison: true, _skipForecast: true });
  return {
    monthlyTotal: result.monthlyTotal,
    annualTotal: result.annualTotal
  };
}

function summarize(lineItems) {
  const groups = {
    Infrastructure: ["Compute and containers", "Managed database", "Object storage and volumes", "Bandwidth and data transfer", "CDN and edge cache", "Serverless and jobs", "Managed platform services"],
    Intelligence: ["AI API usage"],
    Operations: ["Monitoring and logs", "Secret keys and credentials", "Support plan", "Security and compliance", "Backups and disaster recovery"],
    Business: ["Domain, DNS, and email", "Selected service add-ons", "Contingency buffer"]
  };

  return Object.entries(groups).map(([label, names]) => {
    const amount = lineItems
      .filter((line) => names.includes(line.name))
      .reduce((sum, line) => sum + line.amount, 0);
    return { label, amount: roundMoney(amount) };
  });
}

function buildRecommendation(input, provider, monthlyTotal, providers) {
  const cheapest = providers[0];
  const chosen = providers.find((candidate) => candidate.label === provider.label);
  const savings = chosen ? Math.max(0, chosen.total - cheapest.total) : 0;
  const aiShare = input.aiRequests > 0 ? "Track AI calls per customer and set usage limits before launch." : "Add AI later only after the core workflow proves retention.";
  const latencyAdvice = input.latencyTarget === "global"
    ? "Use CDN-first pages, regional API routing, and keep database writes in one primary region until revenue justifies multi-region."
    : "Start with one strong region, CDN static assets, and add edge routing only when latency metrics prove the need.";
  const scaleAdvice = input.monthlyUsers > 100000
    ? "Reserve capacity for steady workloads and keep burst traffic on autoscaling or serverless services."
    : "Use managed services and autoscaling minimums to keep fixed monthly burn low.";

  return {
    headline: savings > 25
      ? `${cheapest.label} is the leanest option in this scenario, saving about $${roundMoney(savings)} per month.`
      : `${provider.label} is competitive for this scenario if its ecosystem matches your team.`,
    bullets: [
      scaleAdvice,
      latencyAdvice,
      aiShare,
      `Keep a monthly cloud budget guardrail around $${roundMoney(monthlyTotal * 1.15)} for safe launch planning.`,
      "Treat secrets, domain renewals, DNS, and email as launch-critical operating costs, not later cleanup.",
      "Review logs, idle databases, orphaned storage, and AI retries every week during the first two months."
    ]
  };
}

function buildForecast(input) {
  const months = Math.max(3, Math.min(24, Math.round(input.growthMonths || 12)));
  const startUsers = Math.max(0, input.currentMonthlyUsers || Math.round(input.monthlyUsers * 0.35));
  const targetUsers = Math.max(startUsers, input.targetMonthlyUsers || input.monthlyUsers);
  const startSpend = Math.max(0, input.currentMonthlySpend || 0);

  return Array.from({ length: months }, (_, index) => {
    const progress = months === 1 ? 1 : index / (months - 1);
    const ramp = easeOut(progress);
    const monthlyUsers = Math.round(lerp(startUsers, targetUsers, ramp));
    const dataGb = round(lerp(input.dataGb, input.targetDataGb || input.dataGb, ramp), 1);
    const storageGb = round(lerp(input.storageGb, input.targetStorageGb || input.storageGb, ramp), 1);
    const aiRequests = Math.round(lerp(input.aiRequests, input.targetAiRequests || input.aiRequests, ramp));
    const result = estimateCloudBudget({
      ...input,
      monthlyUsers,
      dataGb,
      storageGb,
      aiRequests,
      _skipComparison: true,
      _skipForecast: true
    });
    const monthly = startSpend > 0 && index === 0 ? Math.max(startSpend, result.monthlyTotal * 0.72) : result.monthlyTotal;

    return {
      month: index + 1,
      label: `M${index + 1}`,
      monthlyUsers,
      monthly: roundMoney(monthly),
      annualized: roundMoney(monthly * 12),
      cumulative: roundMoney(monthly * (index + 1))
    };
  });
}

function calculateServiceAddOns(services) {
  return services.reduce((sum, service) => sum + (serviceCatalog[service]?.monthly || 0), 0);
}

function buildServiceSummary(selectedServices) {
  const current = selectedServices.current.map((key) => serviceCatalog[key]?.label || key);
  const future = selectedServices.future.map((key) => serviceCatalog[key]?.label || key);
  const added = selectedServices.future
    .filter((service) => !selectedServices.current.includes(service))
    .map((key) => serviceCatalog[key]?.label || key);

  return { current, future, added };
}

function normalizeServices(input) {
  const current = toServiceArray(input.currentServices);
  const future = Array.from(new Set([...current, ...toServiceArray(input.futureServices)]));
  return { current, future };
}

function toServiceArray(value) {
  const values = Array.isArray(value) ? value : String(value || "").split(",");
  const allowed = Object.keys(serviceCatalog);
  const filtered = values.map((item) => String(item).trim()).filter((item) => allowed.includes(item));
  return filtered.length ? Array.from(new Set(filtered)) : ["compute", "database", "storage", "domain"];
}

function lerp(start, end, progress) {
  return start + (end - start) * progress;
}

function easeOut(value) {
  return 1 - (1 - value) ** 2;
}

function item(name, amount, description) {
  return {
    name,
    amount: roundMoney(amount),
    description
  };
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

function round(value, places) {
  const power = 10 ** places;
  return Math.round(value * power) / power;
}

module.exports = {
  defaultInput,
  estimateCloudBudget
};
