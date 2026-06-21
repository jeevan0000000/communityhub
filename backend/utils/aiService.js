// backend/utils/aiService.js
// ─────────────────────────────────────────────────────────────────────────────
// This file handles all communication with the Google Gemini AI API.
// It exports three functions used by the complaint controller:
//   1. categorizeComplaint  → returns a category string like "plumbing"
//   2. assignPriority       → returns "low", "medium", or "high"
//   3. summarizeComplaint   → returns a one-sentence summary string
//
// DESIGN DECISION: Every function returns a safe default value if AI fails.
// This means the complaint module never crashes even if Gemini is unavailable.
// ─────────────────────────────────────────────────────────────────────────────

// We use Node's built-in 'https' module — no npm install needed
const https = require('https');

// ─────────────────────────────────────────────────────────────────────────────
// CORE HELPER: callGemini(prompt)
// Sends a text prompt to the Gemini REST API and returns the response text.
// All three AI features call this same function with different prompts.
// ─────────────────────────────────────────────────────────────────────────────
async function callGemini(prompt) {

  // Read API key from environment variable set in .env
  const apiKey = process.env.GEMINI_API_KEY;

  // Read model name from environment — defaults to gemini-1.5-flash if not set
  // gemini-1.5-flash is free, fast, and accurate enough for classification tasks
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

  // If the key is missing or still the placeholder value, skip AI entirely
  // The calling function will use its fallback default value instead
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.warn('⚠️  GEMINI_API_KEY not configured. AI features will use fallback defaults.');
    return null;
  }

  // Gemini REST API endpoint — generateContent accepts a prompt and returns text
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  // Build the JSON body that Gemini's API expects
  // 'contents' is an array of conversation turns — we only need one user turn
  // 'parts' is an array of content pieces within that turn
  const requestBody = JSON.stringify({
    contents: [
      {
        parts: [
          { text: prompt }
        ]
      }
    ],
    // generationConfig controls the model's output behaviour
    generationConfig: {
      // temperature 0.1 = very deterministic, consistent answers
      // Higher temperature = more creative but less predictable
      // For classification (category, priority) we want low temperature
      temperature: 0.1,

      // Limit output length — we only need short answers like "plumbing" or "high"
      // 256 tokens is more than enough for any of our three tasks
      maxOutputTokens: 256,
    }
  });

  // HTTP requests in Node.js are asynchronous, so we wrap in a Promise
  return new Promise((resolve) => {

    // Options for the HTTPS request
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Content-Length is required by some servers to know when the body ends
        'Content-Length': Buffer.byteLength(requestBody)
      }
    };

    // Make the HTTPS POST request to Google's servers
    const req = https.request(url, options, (res) => {
      // 'data' will accumulate all response chunks
      let data = '';

      // The response arrives in chunks — append each chunk to our data string
      res.on('data', (chunk) => {
        data += chunk;
      });

      // When all chunks have arrived, process the complete response
      res.on('end', () => {
        try {
          // Parse the complete JSON response from Gemini
          const parsed = JSON.parse(data);

          // Navigate Gemini's nested response structure to get the text
          // Full path: response → candidates[0] → content → parts[0] → text
          // Using optional chaining (?.) so it returns undefined instead of throwing
          // if any level of the object is missing
          const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;

          if (text) {
            // Remove leading/trailing whitespace and newlines from the response
            resolve(text.trim());
          } else {
            // Gemini responded but the structure was unexpected
            // Log the full response so you can debug during development
            console.error('Gemini returned unexpected structure:', JSON.stringify(parsed));
            resolve(null);
          }

        } catch (parseError) {
          // The response was not valid JSON — log for debugging
          console.error('Failed to parse Gemini response as JSON:', parseError.message);
          resolve(null);
        }
      });
    });

    // Handle network-level errors: no internet, DNS failure, timeout, etc.
    // We resolve(null) instead of reject() so the calling function can use fallback
    req.on('error', (networkError) => {
      console.error('Gemini API network error:', networkError.message);
      resolve(null);
    });

    // Write the request body and signal the end of the request
    req.write(requestBody);
    req.end();
  });
}


// ─────────────────────────────────────────────────────────────────────────────
// FEATURE 1: categorizeComplaint(title, description)
// Sends the complaint text to Gemini and returns one category word.
// Returns one of: 'plumbing', 'electrical', 'security', 'cleanliness',
//                 'noise', 'parking', 'other'
// Falls back to 'other' if AI is unavailable or returns an invalid value.
// ─────────────────────────────────────────────────────────────────────────────
async function categorizeComplaint(title, description) {

  // The prompt is carefully engineered to force exactly one word in response.
  // The RULES section and the examples train Gemini on what we expect.
  // The "Category:" at the end signals Gemini to complete the sentence.
  const prompt = `You are a complaint categorization system for a residential apartment community.

Complaint Title: "${title}"
Complaint Description: "${description}"

RULES:
- Read the complaint carefully.
- Return ONLY one word from this exact list: plumbing, electrical, security, cleanliness, noise, parking, other
- Do NOT explain your answer.
- Do NOT add punctuation or extra words.
- Return ONLY the single category word.

Category examples:
- Water pipe leaking, tap dripping, drain blocked → plumbing
- Light not working, power cut, switchboard sparking → electrical
- Stranger in premises, break-in, suspicious activity → security
- Garbage not collected, dirty common area, pest infestation → cleanliness
- Loud music, construction noise, barking dogs → noise
- Car blocking spot, parking gate broken, unauthorized parking → parking
- Elevator broken, wall crack, AC not working → other

Category:`;

  // Call the Gemini API with our prompt
  const result = await callGemini(prompt);

  if (result) {
    // Convert to lowercase and strip any punctuation Gemini might have added
    // For example, Gemini might return "plumbing." or "Plumbing" — we normalize both
    const cleaned = result.toLowerCase().replace(/[^a-z]/g, '');

    // These must exactly match the enum values in your Complaint model
    const validCategories = ['plumbing', 'electrical', 'security', 'cleanliness', 'noise', 'parking', 'other'];

    // Only use the result if it's a recognized category
    if (validCategories.includes(cleaned)) {
      return cleaned;
    }

    // If Gemini returned something not in our list, log it for debugging
    console.warn(`Gemini returned unrecognized category: "${result}" — using fallback "other"`);
  }

  // Safe fallback: 'other' is always a valid category in the database
  return 'other';
}


// ─────────────────────────────────────────────────────────────────────────────
// FEATURE 2: assignPriority(title, description)
// Sends the complaint text to Gemini and returns one priority word.
// Returns one of: 'low', 'medium', 'high'
// Falls back to 'medium' if AI is unavailable or returns an invalid value.
// ─────────────────────────────────────────────────────────────────────────────
async function assignPriority(title, description) {

  const prompt = `You are a complaint priority assessment system for a residential apartment community.

Complaint Title: "${title}"
Complaint Description: "${description}"

RULES:
- Return ONLY one word: low, medium, or high
- Do NOT explain your answer.
- Do NOT add punctuation or extra words.
- Return ONLY the priority word.

Priority guidelines:
- high: Safety hazards (flooding, fire risk, electrical danger), security breaches, complete loss of essential service (no water, no power), structural damage, medical emergency access blocked
- medium: Broken shared equipment, recurring problems, multiple residents affected, significant inconvenience but not dangerous, pest infestation
- low: Minor cosmetic issues, suggestions for improvement, single minor incident, non-urgent requests, general feedback

Priority:`;

  const result = await callGemini(prompt);

  if (result) {
    // Normalize the response the same way as category
    const cleaned = result.toLowerCase().replace(/[^a-z]/g, '');
    const validPriorities = ['low', 'medium', 'high'];

    if (validPriorities.includes(cleaned)) {
      return cleaned;
    }

    console.warn(`Gemini returned unrecognized priority: "${result}" — using fallback "medium"`);
  }

  // Safe fallback: 'medium' is a neutral, safe default
  return 'medium';
}


// ─────────────────────────────────────────────────────────────────────────────
// FEATURE 3: summarizeComplaint(title, description)
// If the complaint description is longer than 100 characters, sends it to
// Gemini and returns a one-sentence summary (max ~20 words).
// If the description is already short, returns it unchanged.
// Falls back to the first 100 characters if AI fails.
// ─────────────────────────────────────────────────────────────────────────────
async function summarizeComplaint(title, description) {

  // Skip the API call for short descriptions — saves quota and latency
  // 100 characters is roughly one sentence already
  if (!description || description.length <= 100) {
    return description || '';
  }

  const prompt = `You are a complaint summary system for a residential apartment community.

Complaint Title: "${title}"
Complaint Description: "${description}"

RULES:
- Write exactly ONE concise sentence summarizing the main issue.
- Maximum 20 words.
- Be specific — mention the type of problem and location if provided.
- Do NOT start with "The resident" or "A resident" or "The complaint".
- Do NOT add quotation marks around your answer.
- Do NOT add any punctuation at the start.
- Write in present tense (e.g., "Water leaking from pipe near elevator on 3rd floor.")

Summary:`;

  const result = await callGemini(prompt);

  // Validate the summary: it should be meaningful (more than a few characters)
  if (result && result.length > 10) {
    return result;
  }

  // Fallback: take the first 100 characters of the original description
  // This ensures the admin always sees something useful even without AI
  return description.substring(0, 100) + '...';
}


// Export all three functions for use in the complaint controller
module.exports = {
  categorizeComplaint,
  assignPriority,
  summarizeComplaint
};