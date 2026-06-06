const express = require("express");
const router = express.Router();
const chatbotController = require("../controllers/chatbotController");

// Chat message endpoint
router.post("/message", chatbotController.chatMessage);

// Clear chat history
router.post("/clear", chatbotController.clearChat);

// Stream endpoint (for future use)
router.post("/stream", chatbotController.chatMessageStream);

module.exports = router;
