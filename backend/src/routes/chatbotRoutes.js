import { Router } from "express";
import { getChatbotConfig, sendMessage } from "../controllers/chatbotController.js";
import { optionalAuth } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimit.js";

const router = Router();

// One customer should not be able to hammer the assistant or an external AI
// provider. 30 questions per minute per IP is plenty for a shop assistant.
const chatbotLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 30,
  message: "You're asking questions a little too quickly.",
});

router.get("/config", getChatbotConfig);
router.post("/message", optionalAuth, chatbotLimiter, sendMessage);

export default router;
