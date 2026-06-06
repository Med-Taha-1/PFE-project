import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

// Create axios instance with base URL
const chatbotAPI = axios.create({
  baseURL: `${API_BASE_URL}/chatbot`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Send message to chatbot
export const sendChatMessage = async (message, sessionId) => {
  try {
    const response = await chatbotAPI.post("/message", {
      message,
      sessionId,
    });
    return response.data;
  } catch (error) {
    console.error("Error sending message:", error);
    // If the backend responded with a structured payload (e.g. 500 from Groq fallback),
    // surface it so the UI can show the real reason instead of "can't connect".
    if (error.response?.data) {
      return {
        success: false,
        message:
          error.response.data.message ||
          error.response.data.error ||
          "Le serveur a renvoyé une erreur.",
        details: error.response.data.details,
      };
    }
    throw error;
  }
};

// Clear chat history
export const clearChatHistory = async (sessionId) => {
  try {
    const response = await chatbotAPI.post("/clear", {
      sessionId,
    });
    return response.data;
  } catch (error) {
    console.error("Error clearing chat:", error);
    throw error;
  }
};

export default chatbotAPI;
