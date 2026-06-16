require("dotenv").config();

const express = require("express");
const path = require("path");
const { estimateCloudBudget, defaultInput } = require("./src/estimator");
const { generateAiEstimate } = require("./src/aiAdvisor");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  const estimate = estimateCloudBudget(defaultInput);
  res.render("index", {
    form: defaultInput,
    estimate,
    submitted: false,
    openAiModel: process.env.OPENAI_MODEL || "gpt-5.5"
  });
});

app.post("/estimate", (req, res) => {
  const form = normalizeInput(req.body);
  const estimate = estimateCloudBudget(form);
  res.render("index", {
    form,
    estimate,
    submitted: true,
    openAiModel: process.env.OPENAI_MODEL || "gpt-5.5"
  });
});

app.post("/api/estimate", (req, res) => {
  const form = normalizeInput(req.body);
  res.json(estimateCloudBudget(form));
});

app.post("/api/ai-estimate", async (req, res) => {
  try {
    const form = normalizeInput(req.body);
    const estimate = estimateCloudBudget(form);
    const ai = await generateAiEstimate({
      form,
      estimate,
      userPrompt: req.body.prompt || req.body.userPrompt || ""
    });

    res.json({
      estimate,
      ai
    });
  } catch (error) {
    res.status(500).json({
      error: "AI estimate failed",
      message: error.message
    });
  }
});

function normalizeInput(body) {
  const numberField = (name, fallback) => {
    const value = Number(body[name]);
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  };
  const arrayField = (name, fallback) => {
    const value = body[name];
    if (Array.isArray(value)) return value.map(String);
    if (typeof value === "string" && value.includes(",")) return value.split(",").map((item) => item.trim());
    if (typeof value === "string" && value.length) return [value];
    return fallback;
  };

  return {
    appName: String(body.appName || defaultInput.appName).slice(0, 80),
    provider: String(body.provider || defaultInput.provider),
    region: String(body.region || defaultInput.region),
    appType: String(body.appType || defaultInput.appType),
    currentMonthlyUsers: numberField("currentMonthlyUsers", defaultInput.currentMonthlyUsers),
    monthlyUsers: numberField("monthlyUsers", defaultInput.monthlyUsers),
    targetMonthlyUsers: numberField("targetMonthlyUsers", defaultInput.targetMonthlyUsers),
    requestsPerUser: numberField("requestsPerUser", defaultInput.requestsPerUser),
    peakMultiplier: numberField("peakMultiplier", defaultInput.peakMultiplier),
    growthMonths: numberField("growthMonths", defaultInput.growthMonths),
    currentMonthlySpend: numberField("currentMonthlySpend", defaultInput.currentMonthlySpend),
    latencyTarget: String(body.latencyTarget || defaultInput.latencyTarget),
    availability: String(body.availability || defaultInput.availability),
    dataGb: numberField("dataGb", defaultInput.dataGb),
    targetDataGb: numberField("targetDataGb", defaultInput.targetDataGb),
    storageGb: numberField("storageGb", defaultInput.storageGb),
    targetStorageGb: numberField("targetStorageGb", defaultInput.targetStorageGb),
    aiRequests: numberField("aiRequests", defaultInput.aiRequests),
    targetAiRequests: numberField("targetAiRequests", defaultInput.targetAiRequests),
    aiModel: String(body.aiModel || defaultInput.aiModel),
    teamSize: numberField("teamSize", defaultInput.teamSize),
    environments: numberField("environments", defaultInput.environments),
    domainPlan: String(body.domainPlan || defaultInput.domainPlan),
    secretsPlan: String(body.secretsPlan || defaultInput.secretsPlan),
    supportPlan: String(body.supportPlan || defaultInput.supportPlan),
    observabilityLevel: String(body.observabilityLevel || defaultInput.observabilityLevel),
    currentServices: arrayField("currentServices", defaultInput.currentServices),
    futureServices: arrayField("futureServices", defaultInput.futureServices)
  };
}

const server = app.listen(PORT, () => {
  console.log(`CloudSaver is running at http://localhost:${PORT}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Stop the other server or set a different PORT in .env.`);
    process.exit(1);
  }

  console.error("CloudSaver failed to start:", error);
  process.exit(1);
});
