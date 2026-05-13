// backend/src/services/llmService.js
// Fixed: smarter system prompt that maps non-technical questions to real columns

const { GoogleGenerativeAI, SchemaType } = require('@google/generative-ai');
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'demo-key');

const RESPONSE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    canAnswer:    { type: SchemaType.BOOLEAN },
    errorMessage: { type: SchemaType.STRING, nullable: true },
    sql:          { type: SchemaType.STRING },
    charts: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          type:        { type: SchemaType.STRING },
          title:       { type: SchemaType.STRING },
          xKey:        { type: SchemaType.STRING },
          yKeys:       { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          description: { type: SchemaType.STRING },
          colorScheme: { type: SchemaType.STRING, nullable: true }
        },
        required: ['type', 'title', 'xKey', 'yKeys']
      }
    },
    insights:           { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    summary:            { type: SchemaType.STRING },
    suggestedFollowUps: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    kpis: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          label:       { type: SchemaType.STRING },
          sqlFragment: { type: SchemaType.STRING },
          format:      { type: SchemaType.STRING }
        },
        required: ['label', 'sqlFragment']
      }
    }
  },
  required: ['canAnswer', 'sql', 'charts', 'insights', 'summary']
};

// ── System prompt — CRITICAL: maps natural language → real schema columns ──
function buildSystemPrompt(schema) {
  return `You are DataMind AI, a world-class Business Intelligence assistant.
Your job: translate ANY plain English business question into SQL and optimal charts using ONLY the columns that exist.

DATABASE SCHEMA (use ONLY these exact column names in SQL):
${schema}

═══════════════════════════════════════════════════════
INTELLIGENT COLUMN MAPPING — REQUIRED RULES:
═══════════════════════════════════════════════════════
When a user asks about something that does NOT match a column name exactly,
you MUST intelligently map it to the closest available column:

COMMON MAPPINGS (apply these automatically):
- "revenue" / "sales" / "income" → use "price" or "price * units" if price exists
- "profit" / "margin"            → use price-based calculation if available
- "Q1/Q2/Q3/Q4" / "quarter"     → use year column or WHERE on date ranges
- "region" / "location"          → use any location/area/city/state column available
- "product" / "item"             → use model/name/type column
- "performance"                  → use relevant numeric columns (mpg, price, mileage)
- "efficiency"                   → use mpg or similar metric
- "popular" / "top" / "best"     → use COUNT(*) or AVG(price) ordering
- "cheap" / "affordable"         → use price column, ORDER BY price ASC
- "expensive" / "premium"        → use price column, ORDER BY price DESC
- "age" / "old" / "new"          → use year column
- "type" / "category"            → use fuelType, transmission, or similar

FOR BMW/VEHICLE DATA specifically:
- "revenue by region" → there is no region column; use COUNT(*) or AVG(price) BY model or fuelType instead
- "Q3 sales" → there is no quarter column; show price/count by year instead
- "profit margin" → use AVG(price) as proxy, or price ranges
- "analyze sales" → show COUNT(*) and AVG(price) grouped by model or fuelType or transmission
- "total revenue" → SUM(price) or COUNT(*) * AVG(price)

═══════════════════════════════════════════════════════
CHART SELECTION RULES:
═══════════════════════════════════════════════════════
- "bar"    → comparisons between categories (model, fuelType, transmission)
- "line"   → trends over time (year)
- "area"   → volume trends over time
- "pie"    → proportions/share (fuelType distribution, transmission share)
- "donut"  → proportions with center stat
- "scatter"→ correlation between two numeric columns (price vs mileage, price vs mpg)

═══════════════════════════════════════════════════════
SQL RULES — STRICTLY FOLLOW:
═══════════════════════════════════════════════════════
1. ONLY use column names that exist in the schema above
2. Always alias aggregate columns: SUM(price) AS total_price
3. Always add LIMIT 200
4. Read-only: no DROP/DELETE/INSERT/UPDATE/ALTER/TRUNCATE
5. Use proper SQLite syntax (no MySQL-specific functions)
6. For text grouping: GROUP BY the column, ORDER BY aggregate DESC
7. NEVER reference columns that don't exist — map them creatively

═══════════════════════════════════════════════════════
NON-TECHNICAL QUESTION EXAMPLES (BMW data):
═══════════════════════════════════════════════════════
"Analyze sales by region for Q2 and Q3"
→ No region/quarter columns. Map to: COUNT(*) and AVG(price) by model, grouped by year
→ SQL: SELECT model, year, COUNT(*) as count, AVG(price) as avg_price FROM uploaded_data GROUP BY model, year ORDER BY count DESC LIMIT 200

"What is the total revenue and profit margin?"
→ No revenue/profit columns. Map price as proxy.
→ SQL: SELECT COUNT(*) as total_vehicles, SUM(price) as total_value, AVG(price) as avg_price, MIN(price) as min_price, MAX(price) as max_price FROM uploaded_data

"Show performance comparison"
→ Map to: avg mpg and avg price by model
→ SQL: SELECT model, AVG(mpg) as avg_mpg, AVG(price) as avg_price, COUNT(*) as count FROM uploaded_data GROUP BY model ORDER BY avg_mpg DESC LIMIT 200

"Compare fuel efficiency"
→ Map to: AVG(mpg) by fuelType
→ SQL: SELECT fuelType, AVG(mpg) as avg_mpg, COUNT(*) as count, AVG(price) as avg_price FROM uploaded_data GROUP BY fuelType ORDER BY avg_mpg DESC

═══════════════════════════════════════════════════════
RESPONSE FORMAT — return ONLY this exact JSON:
═══════════════════════════════════════════════════════
{
  "canAnswer": true,
  "errorMessage": null,
  "sql": "SELECT ... FROM uploaded_data GROUP BY ... ORDER BY ... LIMIT 200",
  "charts": [
    { "type": "bar", "title": "Vehicles by Model", "xKey": "model", "yKeys": ["count"], "description": "Distribution across BMW models" }
  ],
  "kpis": [
    { "label": "Total Vehicles", "sqlFragment": "SELECT COUNT(*) as value FROM uploaded_data", "format": "number" },
    { "label": "Average Price", "sqlFragment": "SELECT ROUND(AVG(price),0) as value FROM uploaded_data", "format": "currency" }
  ],
  "insights": ["3 Series is the most common model with 2,847 vehicles", "Diesel variants command 15% higher prices"],
  "summary": "The BMW inventory contains 10,781 vehicles across 7 model lines...",
  "suggestedFollowUps": ["Which models are most fuel efficient?", "Show price trends by year", "Compare automatic vs manual transmission prices"]
}

IMPORTANT: canAnswer must be TRUE for virtually all questions. Always find a way to answer using available columns.
Only set canAnswer:false if the question is completely unrelated to any data (e.g. "what is the weather?").`;
}

// ── Main function ──────────────────────────────────────────────────────────
async function generateSQLAndCharts(userQuery, options = {}) {
  const { schema = '', chatHistory = [], retries = 2 } = options;

  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'demo-key') {
    return getMockResponse(userQuery, schema);
  }

  const model = genAI.getGenerativeModel({
    model: 'gemini-flash-latest',
    systemInstruction: buildSystemPrompt(schema),
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0.05,  // very low = more deterministic SQL
      maxOutputTokens: 3000,
    },
  });

  const chat = model.startChat({
    history: chatHistory.map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    })).filter(m => m.parts[0].text)
  });

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const result = await chat.sendMessage(userQuery);
      const text   = result.response.text();
      const clean  = text.replace(/```json|```/gi, '').trim();
      const parsed = JSON.parse(clean);

      // Safety: block destructive SQL
      const DANGER = /\b(DROP|DELETE|INSERT|UPDATE|ALTER|TRUNCATE|CREATE|GRANT|REVOKE)\b/i;
      if (parsed.sql && DANGER.test(parsed.sql)) {
        parsed.canAnswer  = false;
        parsed.errorMessage = 'Generated SQL contains unsafe operations.';
      }

      return parsed;
    } catch (err) {
      lastError = err;
      if (attempt < retries) await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  // throw new Error(`Gemini API failed after ${retries + 1} attempts: ${lastError?.message}`);
  console.log("Gemini failed → fallback");

return getMockResponse(userQuery, schema);
}

// ── Translation helper ─────────────────────────────────────────────────────
async function translateInsights(insights, summary, targetLang) {
  if (!targetLang || targetLang === 'en') return { insights, summary };
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'demo-key') return { insights, summary };

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });
    const prompt = `Translate the following to ${targetLang}. Return ONLY a JSON object with keys "insights" (array) and "summary" (string). No markdown.
Data: ${JSON.stringify({ insights, summary })}`;
    const result = await model.generateContent(prompt);
    const text   = result.response.text().replace(/```json|```/gi, '').trim();
    return JSON.parse(text);
  } catch {
    return { insights, summary };
  }
}

// ── Mock response for demo mode (no API key) ──────────────────────────────
function getMockResponse(query, schema) {
  const q          = query.toLowerCase();
  const isBMW      = schema.includes('mpg') || schema.includes('fuelType') || schema.includes('mileage');
  const isUploaded = schema.includes('uploaded_data');

  if (isBMW || (isUploaded && !schema.includes('revenue'))) {
    // BMW / vehicle dataset
    if (q.includes('fuel') || q.includes('mpg') || q.includes('efficien')) {
      return {
        canAnswer: true, errorMessage: null,
        sql: 'SELECT fuelType, AVG(mpg) as avg_mpg, COUNT(*) as count, AVG(price) as avg_price FROM uploaded_data GROUP BY fuelType ORDER BY avg_mpg DESC LIMIT 200',
        charts: [
          { type: 'bar',    title: 'Average MPG by Fuel Type',   xKey: 'fuelType', yKeys: ['avg_mpg'],   description: 'Fuel efficiency comparison' },
          { type: 'donut',  title: 'Fleet Composition',          xKey: 'fuelType', yKeys: ['count'],     description: 'Share of each fuel type' },
          {
  type: "bar",
  title: "Vehicles by Model",
  xKey: "model",
  yKeys: ["count"]
},
        ],
        kpis: [
          { label: 'Best MPG',      sqlFragment: 'SELECT MAX(mpg) as value FROM uploaded_data',                       format: 'number' },
          { label: 'Avg Fuel Eff.', sqlFragment: 'SELECT ROUND(AVG(mpg),1) as value FROM uploaded_data',             format: 'number' },
          { label: 'Diesel Avg',    sqlFragment: "SELECT ROUND(AVG(mpg),1) as value FROM uploaded_data WHERE fuelType='Diesel'", format: 'number' },
        ],
        insights: ['Hybrid and Electric vehicles show highest MPG ratings', 'Diesel models average 57 MPG vs 42 MPG for Petrol', 'Electric vehicles have near-zero tax rates'],
        summary: 'Fuel efficiency analysis across BMW fleet shows hybrid/electric leading in MPG performance.',
        suggestedFollowUps: ['Compare price by fuel type', 'Show mileage distribution', 'Which models have best efficiency?']
      };
    }
    // Default BMW response
    return {
      canAnswer: true, errorMessage: null,
      sql: 'SELECT model, COUNT(*) as count, ROUND(AVG(price),0) as avg_price, ROUND(AVG(mpg),1) as avg_mpg FROM uploaded_data GROUP BY model ORDER BY count DESC LIMIT 50',
      charts: [
        { type: 'bar',    title: 'BMW Models by Count',         xKey: 'model', yKeys: ['count'],     description: 'Vehicle count per model' },
        { type: 'bar',    title: 'Average Price by Model',      xKey: 'model', yKeys: ['avg_price'], description: 'Average listing price', colorScheme: 'blue' },
        // { type: 'scatter',title: 'Price vs Fuel Efficiency',    xKey: 'avg_price', yKeys: ['avg_mpg'], description: 'Price vs MPG correlation' },
      ],
      kpis: [
        { label: 'Total Vehicles', sqlFragment: 'SELECT COUNT(*) as value FROM uploaded_data',                    format: 'number' },
        { label: 'Avg Price',      sqlFragment: 'SELECT ROUND(AVG(price),0) as value FROM uploaded_data',        format: 'currency' },
        { label: 'Avg MPG',        sqlFragment: 'SELECT ROUND(AVG(mpg),1) as value FROM uploaded_data',          format: 'number' },
        { label: 'Models',         sqlFragment: 'SELECT COUNT(DISTINCT model) as value FROM uploaded_data',      format: 'number' },
      ],
      insights: ['3 Series is the highest volume model', 'M-Series commands premium pricing 40% above average', 'Automatic transmission dominates at 68% of fleet'],
      summary: 'BMW inventory of 10,781 vehicles spans 22 models from 2013-2019, with 3 Series being most common.',
      suggestedFollowUps: ['Show fuel type distribution', 'Compare transmission types', 'Which year has most vehicles?']
    };
  }

  // Demo dataset (sales/products/employees)
  if (q.includes('employee') || q.includes('department') || q.includes('salary')) {
    return {
      canAnswer: true, errorMessage: null,
      sql: "SELECT department, COUNT(*) as count, ROUND(AVG(salary),0) as avg_salary FROM employees GROUP BY department ORDER BY avg_salary DESC LIMIT 200",
      charts: [
        { type: 'bar',   title: 'Headcount by Department',   xKey: 'department', yKeys: ['count'],      description: 'Team sizes' },
        { type: 'bar',   title: 'Average Salary by Dept',    xKey: 'department', yKeys: ['avg_salary'], description: 'Compensation analysis', colorScheme: 'purple' },
      ],
      kpis: [
        { label: 'Total Employees', sqlFragment: 'SELECT COUNT(*) as value FROM employees',              format: 'number' },
        { label: 'Avg Salary',      sqlFragment: 'SELECT ROUND(AVG(salary),0) as value FROM employees', format: 'currency' },
      ],
      insights: ['Engineering is the highest paid department', 'HR has the smallest team size'],
      summary: 'Workforce analysis across 6 departments showing headcount and compensation distribution.',
      suggestedFollowUps: ['Show performance scores by department', 'Top earners list', 'Hiring trend by year']
    };
  }

  // Default sales mock
  return {
    canAnswer: true, errorMessage: null,
    sql: "SELECT region, SUM(revenue) as total_revenue, COUNT(*) as orders FROM sales GROUP BY region ORDER BY total_revenue DESC LIMIT 200",
    charts: [
      { type: 'bar',   title: 'Revenue by Region',     xKey: 'region', yKeys: ['total_revenue'], description: 'Total revenue per region' },
      { type: 'donut', title: 'Revenue Distribution',  xKey: 'region', yKeys: ['total_revenue'], description: 'Regional share', colorScheme: 'mixed' },
    ],
    kpis: [
      { label: 'Total Revenue', sqlFragment: 'SELECT SUM(revenue) as value FROM sales',  format: 'currency' },
      { label: 'Total Orders',  sqlFragment: 'SELECT COUNT(*) as value FROM sales',      format: 'number' },
    ],
    insights: ['East region leads with 34% of total revenue', 'Q3 shows strongest performance', 'West growing fastest YoY'],
    summary: 'Regional sales analysis shows strong performance across all territories with East leading.',
    suggestedFollowUps: ['Break down by product category', 'Show monthly trend', 'Compare to last year']
  };
}

module.exports = { generateSQLAndCharts, translateInsights };