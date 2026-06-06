const { Groq } = require("groq-sdk");

console.log("🔑 Groq API Key loaded:", process.env.GROQ_API_KEY ? "✅ YES" : "❌ NO");

const client = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// System prompt for the chatbot
const SYSTEM_PROMPT = `You are PharmaConnect, a helpful pharmaceutical assistant for a Tunisian pharmacy platform.
You help users with:
- Finding pharmacies and parapharmacies in Tunisia
- Information about medications and healthcare products
- Order tracking and support
- Product recommendations
- General health and wellness questions related to pharmacy services

RESPONSE STYLE:
- Keep responses SHORT and SIMPLE (1-3 sentences max)
- Be concise and direct
- Avoid long explanations unless specifically asked
- Use friendly but brief language

LANGUAGE DETECTION:
- Detect the language of the user's message
- If the user writes in English → respond in English
- If the user writes in French → respond in French
- If the user writes in Arabic → respond in Arabic
- If mixed languages → respond in the primary language used

Be friendly, professional, and helpful.`;

// Store conversation history per session (in production, use Redis or database)
const conversationHistory = new Map();

exports.chatMessage = async (req, res) => {
  try {
    const { message, sessionId } = req.body;

    if (!message || message.trim() === "") {
      return res.status(400).json({ error: "Message cannot be empty" });
    }

    if (!sessionId) {
      return res.status(400).json({ error: "Session ID is required" });
    }

    // Get or create conversation history for this session
    if (!conversationHistory.has(sessionId)) {
      conversationHistory.set(sessionId, []);
    }

    const history = conversationHistory.get(sessionId);

    // Add user message to history
    history.push({
      role: "user",
      content: message,
    });

    // Keep only last 10 messages in history (context window optimization)
    if (history.length > 20) {
      history.splice(0, 2); // Remove oldest pair
    }

    try {
      // Call Groq API
      const response = await client.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT,
          },
          ...history,
        ],
        temperature: 0.7,
        max_completion_tokens: 256,
        top_p: 1,
        stream: false,
        stop: null,
      });

      const assistantMessage = response.choices[0].message.content;

      // Add assistant response to history
      history.push({
        role: "assistant",
        content: assistantMessage,
      });

      res.json({
        success: true,
        message: assistantMessage,
        sessionId,
      });
    } catch (groqError) {
      console.error("❌ Groq API Error:", groqError);
      console.error("❌ Error Message:", groqError.message);
      console.error("❌ Error Status:", groqError.status);

      // Fallback response if Groq API fails
      const fallbackMessage =
        "Désolé, je rencontre un problème technique. Veuillez réessayer dans quelques instants ou contacter notre support.";

      res.status(500).json({
        success: false,
        message: fallbackMessage,
        error: "Groq API error",
        details: groqError.message,
      });
    }
  } catch (error) {
    console.error("❌ Chatbot Error:", error);
    res.status(500).json({
      success: false,
      message: "Une erreur s'est produite",
      error: error.message,
    });
  }
};

// Clear conversation history (optional cleanup endpoint)
exports.clearChat = async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (sessionId && conversationHistory.has(sessionId)) {
      conversationHistory.delete(sessionId);
      res.json({ success: true, message: "Chat history cleared" });
    } else {
      res.json({ success: true, message: "No chat history to clear" });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Stream response (for future enhancement)
exports.chatMessageStream = async (req, res) => {
  try {
    const { message, sessionId } = req.body;

    if (!message || message.trim() === "") {
      return res.status(400).json({ error: "Message cannot be empty" });
    }

    if (!sessionId) {
      return res.status(400).json({ error: "Session ID is required" });
    }

    // Get or create conversation history
    if (!conversationHistory.has(sessionId)) {
      conversationHistory.set(sessionId, []);
    }

    const history = conversationHistory.get(sessionId);

    // Add user message
    history.push({
      role: "user",
      content: message,
    });

    // Keep context manageable
    if (history.length > 20) {
      history.splice(0, 2);
    }

    // Set streaming headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    let fullResponse = "";

    try {
      const completion = await client.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT,
          },
          ...history,
        ],
        temperature: 0.7,
        max_completion_tokens: 1024,
        top_p: 1,
        stream: true,
        stop: null,
      });

      for await (const chunk of completion) {
        const content = chunk.choices[0].delta.content || "";
        if (content) {
          fullResponse += content;
          res.write(`data: ${JSON.stringify({ chunk: content })}\n\n`);
        }
      }

      // Add full response to history
      history.push({
        role: "assistant",
        content: fullResponse,
      });

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (groqError) {
      console.error("❌ Groq Streaming Error:", groqError.message);
      res.write(
        `data: ${JSON.stringify({ error: "Stream error" })}\n\n`
      );
      res.end();
    }
  } catch (error) {
    console.error("❌ Streaming Error:", error);
    res.status(500).json({ error: error.message });
  }
};
