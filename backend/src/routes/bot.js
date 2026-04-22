import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { db } from "../db.js";
import { optionalAuth } from "../middleware/optionalAuth.js";

const router = Router();

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const FRONTEND_BASE_URL = process.env.FRONTEND_BASE_URL || "http://localhost:5173";
const GEMINI_API_KEY = String(process.env.GEMINI_API_KEY || "").trim();

const geminiClient = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;
const geminiModel = geminiClient ? geminiClient.getGenerativeModel({ model: GEMINI_MODEL }) : null;

const DOMAIN_KEYWORDS = [
  "listing", "property", "real estate", "rent", "sell", "buy", "land",
  "residential", "house", "apartment", "favorite", "review", "message",
  "owner", "tenant", "admin", "complaint", "payment", "document",
  "hawassa", "subcity", "kebele", "location", "price", "size", "bedroom"
];

const FAQ_ITEMS = [
  { id: "post-listing", question: "How do I post a listing?" },
  { id: "search-listings", question: "Find me listings in Hawassa" },
  { id: "favorite", question: "How do favorites work?" },
  { id: "contact-owner", question: "How can I contact the owner?" }
];

function normalizeText(s) {
  return String(s || "").toLowerCase().trim();
}

function hasDomainSignal(question) {
  const q = normalizeText(question);
  return DOMAIN_KEYWORDS.some((k) => q.includes(k));
}

function isListingSearchIntent(message) {
  const q = normalizeText(message);
  const triggers = [
    "find", "show", "search", "looking for", "need", "available",
    "rent", "buy", "sell", "listing", "property", "apartment", "house", "land"
  ];
  return triggers.some((t) => q.includes(t));
}

function parseListingFilters(message) {
  const q = normalizeText(message);

  const filters = {
    city: "Hawassa",
    subcity: null,
    kebele: null,
    category: null,
    purpose: null,
    minPrice: null,
    maxPrice: null,
    bedrooms: null,
    searchText: null
  };

  if (q.includes("rent") || q.includes("for rent")) filters.purpose = "rent";
  if (q.includes("sell") || q.includes("buy") || q.includes("for sale")) filters.purpose = "sell";

  if (q.includes("land") || q.includes("plot")) filters.category = "land";
  if (q.includes("house") || q.includes("apartment") || q.includes("residential")) {
    filters.category = "residential";
  }

  const bedMatch = q.match(/(\d+)\s*(bedroom|bedrooms|br)\b/);
  if (bedMatch) filters.bedrooms = Number(bedMatch[1]);

  const underMatch = q.match(/(under|below|max)\s+(\d+(?:\.\d+)?)\s*(m|k)?/);
  if (underMatch) {
    let n = Number(underMatch[2]);
    if (underMatch[3] === "m") n *= 1_000_000;
    if (underMatch[3] === "k") n *= 1_000;
    filters.maxPrice = n;
  }

  const betweenMatch = q.match(/between\s+(\d+(?:\.\d+)?)\s*(m|k)?\s+and\s+(\d+(?:\.\d+)?)\s*(m|k)?/);
  if (betweenMatch) {
    let a = Number(betweenMatch[1]);
    let b = Number(betweenMatch[3]);
    if (betweenMatch[2] === "m") a *= 1_000_000;
    if (betweenMatch[2] === "k") a *= 1_000;
    if (betweenMatch[4] === "m") b *= 1_000_000;
    if (betweenMatch[4] === "k") b *= 1_000;
    filters.minPrice = Math.min(a, b);
    filters.maxPrice = Math.max(a, b);
  }

  const knownSubcities = [
    "tabor", "hayik dar", "menehariya", "misrak",
    "bahil adarash", "addis ketema", "hawela tula", "mehal ketema"
  ];
  const foundSubcity = knownSubcities.find((s) => q.includes(s));
  if (foundSubcity) filters.subcity = foundSubcity;

  filters.searchText = q;
  return filters;
}

function buildMongoQuery(filters) {
  const query = { status: "approved" };

  if (filters.city) query["location.city"] = { $regex: `^${filters.city}$`, $options: "i" };
  if (filters.subcity) query["location.subcity"] = { $regex: filters.subcity, $options: "i" };
  if (filters.kebele) query["location.kebele"] = { $regex: filters.kebele, $options: "i" };
  if (filters.category) query.category = filters.category;
  if (filters.purpose) query.purpose = filters.purpose;

  if (filters.minPrice != null || filters.maxPrice != null) {
    query.price = {};
    if (filters.minPrice != null) query.price.$gte = filters.minPrice;
    if (filters.maxPrice != null) query.price.$lte = filters.maxPrice;
  }

  if (filters.bedrooms != null) {
    query["residential.bedrooms"] = { $gte: filters.bedrooms };
  }

  return query;
}

function projectListing(l) {
  return {
    id: l._id.toString(),
    title: l.title,
    description: l.description || null,
    price: l.price,
    size: l.size,
    category: l.category,
    purpose: l.purpose,
    city: l.location?.city || null,
    subcity: l.location?.subcity || null,
    kebele: l.location?.kebele || null,
    bedrooms: l.residential?.bedrooms ?? null,
    url: `${FRONTEND_BASE_URL}/listings/${l._id.toString()}`
  };
}

function buildGeminiPrompt({ systemPrompt, userPrompt }) {
  return [
    systemPrompt ? `System:\n${systemPrompt}` : "",
    userPrompt ? `User:\n${userPrompt}` : ""
  ]
    .filter(Boolean)
    .join("\n\n");
}

async function geminiGenerate({ systemPrompt, userPrompt }) {
  if (!geminiModel) return null;

  try {
    const result = await geminiModel.generateContent(
      buildGeminiPrompt({ systemPrompt, userPrompt })
    );
    return String(result.response?.text() || "").trim();
  } catch (error) {
    console.error("Gemini generate failed:", error.message);
    return null;
  }
}

async function geminiGenerateStream({ systemPrompt, userPrompt, onToken }) {
  if (!geminiModel) return null;

  try {
    const result = await geminiModel.generateContentStream(
      buildGeminiPrompt({ systemPrompt, userPrompt })
    );

    let fullResponse = "";
    for await (const chunk of result.stream) {
      const token = String(chunk.text() || "");
      if (!token) continue;
      fullResponse += token;
      onToken(token);
    }

    return fullResponse.trim();
  } catch (error) {
    console.error("Gemini stream failed:", error.message);
    return null;
  }
}

async function logInteraction(payload) {
  try {
    await db.collection("bot_interactions").insertOne({
      ...payload,
      createdAt: new Date()
    });
  } catch {
    // no-op
  }
}

router.get("/faq", (req, res) => {
  res.json({ items: FAQ_ITEMS });
});

router.post("/chat", optionalAuth, async (req, res) => {
  const userMessage = String(req.body?.message || "").trim();
  if (!userMessage) return res.status(400).json({ error: "message is required" });

  const userId = req.user?.id || null;

  if (!hasDomainSignal(userMessage)) {
    const refusal = "I can only help with this property portal (listings, rent/sell, location, favorites, reviews, messaging, payments, complaints, admin).";
    await logInteraction({
      userId,
      userMessage,
      botResponse: refusal,
      source: "policy_refusal",
      intent: "off_topic"
    });
    return res.json({ response: refusal, source: "policy_refusal", intent: "off_topic", results: [] });
  }

  try {
    if (isListingSearchIntent(userMessage)) {
      const filters = parseListingFilters(userMessage);
      const query = buildMongoQuery(filters);

      const docs = await db.collection("listings")
        .find(query)
        .sort({ createdAt: -1 })
        .limit(8)
        .toArray();

      const results = docs.map(projectListing);

      if (results.length === 0) {
        const noRes = "I could not find matching approved listings. Try changing subcity/category/purpose or broadening price range.";
        await logInteraction({
          userId,
          userMessage,
          botResponse: noRes,
          source: "listing_rag",
          intent: "listing_search",
          filters,
          resultCount: 0
        });
        return res.json({
          response: noRes,
          source: "listing_rag",
          intent: "listing_search",
          filters,
          results: []
        });
      }

      // Try Gemini, fallback to simple response if unavailable
      let responseText;
      let source = "listing_rag";
      
      const context = results.map((r, i) =>
        `${i + 1}. ${r.title} | ${r.category}/${r.purpose} | ${r.price} ETB | ${r.subcity || r.city} | ${r.bedrooms || 0} beds`
      ).join("\n");

      const aiText = await geminiGenerate({
        systemPrompt: "You are a property search assistant. Give a brief, natural recommendation WITHOUT mentioning URLs. Just describe the property features naturally.",
        userPrompt: `User request: ${userMessage}\n\nFound listings:\n${context}`
      });

      if (aiText) {
        responseText = aiText;
      } else {
        // Gemini failed or API key missing, use fallback
        source = "listing_rag_fallback";
        responseText = `I found ${results.length} matching listings in Hawassa. ${
          results.map(r => `${r.title} for ${r.price.toLocaleString()} ETB`).join(". ")
        }`;
      }

      await logInteraction({
        userId,
        userMessage,
        botResponse: responseText,
        source,
        intent: "listing_search",
        filters,
        resultCount: results.length,
        resultIds: results.map((r) => r.id)
      });

      return res.json({
        response: responseText,
        source,
        intent: "listing_search",
        filters,
        results
      });
    }

    // Fallback for general questions
    const supportAnswer = "I can help with listing posting, search filters, favorites, reviews, messaging, payments, and admin actions. Ask me a specific portal task.";
    await logInteraction({
      userId,
      userMessage,
      botResponse: supportAnswer,
      source: "support_qa",
      intent: "platform_qa"
    });

    return res.json({
      response: supportAnswer,
      source: "support_qa",
      intent: "platform_qa",
      results: []
    });
  } catch (err) {
    console.error("Bot error:", err);
    const msg = "Bot is temporarily unavailable. Please try again.";
    await logInteraction({
      userId,
      userMessage,
      botResponse: msg,
      source: "error"
    });
    return res.status(500).json({ error: msg });
  }
});

router.post("/chat/stream", optionalAuth, async (req, res) => {
  const userMessage = String(req.body?.message || "").trim();
  if (!userMessage) {
    return res.status(400).json({ error: "message is required" });
  }

  const userId = req.user?.id || null;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  const sendEvent = (data) => {
    try {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    } catch (e) {
      console.error("Failed to send SSE event:", e.message);
    }
  };

  if (!hasDomainSignal(userMessage)) {
    const refusal = "I can only help with this property portal (listings, rent/sell, location, favorites, reviews, messaging, payments, complaints, admin).";
    sendEvent({ type: 'error', message: refusal });
    
    await logInteraction({
      userId,
      userMessage,
      botResponse: refusal,
      source: "policy_refusal",
      intent: "off_topic"
    });
    
    return res.end();
  }

  try {
    if (isListingSearchIntent(userMessage)) {
      const filters = parseListingFilters(userMessage);
      const query = buildMongoQuery(filters);

      const docs = await db.collection("listings")
        .find(query)
        .sort({ createdAt: -1 })
        .limit(8)
        .toArray();

      const results = docs.map(projectListing);

      if (results.length > 0) {
        sendEvent({ type: 'results', results });
      }

      if (results.length === 0) {
        const noRes = "I could not find matching approved listings. Try changing filters.";
        sendEvent({ type: 'token', content: noRes });
        sendEvent({ type: 'done' });
        
        await logInteraction({
          userId,
          userMessage,
          botResponse: noRes,
          source: "listing_rag",
          intent: "listing_search",
          filters,
          resultCount: 0
        });
        
        return res.end();
      }

      const context = results.map((r, i) =>
        `${i + 1}. ${r.title} | ${r.category}/${r.purpose} | ${r.price} | ${r.city}/${r.subcity || "-"} | bedrooms:${r.bedrooms ?? "-"}`
      ).join("\n");

      const fullResponse = await geminiGenerateStream({
        systemPrompt: "You are a property search assistant. Give brief, natural recommendations without URLs.",
        userPrompt: `User request: ${userMessage}\n\nFound listings:\n${context}`,
        onToken: (token) => sendEvent({ type: 'token', content: token })
      });

      if (!fullResponse) {
        const fallbackMsg = `I found ${results.length} matching listings in Hawassa. ${
          results.slice(0, 3).map(r => `${r.title} for ${r.price.toLocaleString()} ETB`).join(". ")
        }`;
        
        for (const char of fallbackMsg) {
          sendEvent({ type: 'token', content: char });
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        
        sendEvent({ type: 'done' });
        
        await logInteraction({
          userId,
          userMessage,
          botResponse: fallbackMsg,
          source: "listing_rag_fallback",
          intent: "listing_search",
          filters,
          resultCount: results.length
        });
        
        return res.end();
      }

      await logInteraction({
        userId,
        userMessage,
        botResponse: fullResponse,
        source: "listing_rag",
        intent: "listing_search",
        filters,
        resultCount: results.length,
        resultIds: results.map((r) => r.id)
      });

      sendEvent({ type: 'done' });
      return res.end();

    } else {
      // General QA
      const fullResponse = await geminiGenerateStream({
        systemPrompt: "You are a helpful property marketplace assistant. Answer questions about real estate, renting, buying, and using the platform.",
        userPrompt: userMessage,
        onToken: (token) => sendEvent({ type: 'token', content: token })
      });

      if (!fullResponse) {
        const fallbackMsg = "I can help with property searches, listing information, and platform questions. Try asking about listings in Hawassa!";
        
        for (const char of fallbackMsg) {
          sendEvent({ type: 'token', content: char });
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        
        sendEvent({ type: 'done' });
        
        await logInteraction({
          userId,
          userMessage,
          botResponse: fallbackMsg,
          source: "support_qa_fallback",
          intent: "platform_qa"
        });
        
        return res.end();
      }

      await logInteraction({
        userId,
        userMessage,
        botResponse: fullResponse,
        source: "support_qa",
        intent: "platform_qa"
      });

      sendEvent({ type: 'done' });
      return res.end();
    }

  } catch (err) {
    console.error("Bot stream error:", err.message);
    sendEvent({ type: 'error', message: "Bot is temporarily unavailable. Please try again later." });
    
    await logInteraction({
      userId,
      userMessage,
      botResponse: "Error occurred",
      source: "error"
    });
    
    return res.end();
  }
});

export default router;