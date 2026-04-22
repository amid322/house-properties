import "dotenv/config";
import { GoogleGenerativeAI } from "@google/generative-ai";

async function testGemini() {
  try {
    // Initialize the API client with your key from the .env file
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    // Use the "gemini-2.0-flash" model, which is powerful and has a generous free tier
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    console.log("Testing connection to Gemini API...");
    
    // Send a simple test prompt
    const prompt = "Explain the difference between buying and renting a home in 1 sentence.";
    const result = await model.generateContent(prompt);
    const response = result.response.text();

    console.log("\n✅ SUCCESS! Gemini API is working.\n");
    console.log("Prompt:", prompt);
    console.log("Response:", response);

  } catch (error) {
    console.error("\n❌ FAILED! Could not connect to Gemini API.\n");
    console.error("Error details:", error.message);
  }
}

testGemini();