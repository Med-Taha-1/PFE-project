const express = require("express");
const router = express.Router();
const passport = require("passport");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// Issue a token AND register a matching active session on the user. The
// `protect` middleware requires both a `sessionId` JWT claim and a matching
// non-expired entry in `user.activeSessions` — otherwise every OAuth request
// gets rejected with 401 even though the JWT signature is valid.
const issueOAuthSession = async (user, req) => {
  const sessionId = crypto.randomBytes(16).toString("hex");
  const expiresInMs = 7 * 24 * 60 * 60 * 1000;

  const token = jwt.sign(
    { id: user._id, role: user.role, sessionId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  user.activeSessions.push({
    sessionId,
    loginTime: new Date(),
    expiresAt: new Date(Date.now() + expiresInMs),
    device: req.headers["user-agent"] || "Unknown",
    ipAddress: req.ip || "Unknown",
  });

  // Trim history just like the email/password login flow does.
  if (user.activeSessions.length > 10) {
    user.activeSessions = user.activeSessions.slice(-10);
  }

  await user.save();

  return token;
};

const handleOAuthSuccess = async (req, res) => {
  const user = req.user;

  try {
    // Check if user is an existing database user (has _id field)
    if (user._id) {
      // Existing user - direct login
      const token = await issueOAuthSession(user, req);
      const params = new URLSearchParams({
        token,
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role || "user",
      });
      return res.redirect(
        `${process.env.FRONTEND_URL}/oauth/callback?${params}`
      );
    }

    // New user - redirect to confirmation page
    const params = new URLSearchParams({
      email: user.email,
      name: user.displayName,
      provider: user.provider,
    });

    return res.redirect(
      `${process.env.FRONTEND_URL}/oauth-confirm?${params}`
    );
  } catch (err) {
    console.error("❌ handleOAuthSuccess error:", err);
    return res.redirect(`${process.env.FRONTEND_URL}/login?error=oauth_session_failed`);
  }
};

// ───── GOOGLE ─────
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
  })
);

router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: `${process.env.FRONTEND_URL}/login?error=google_failed`,
    session: false,
  }),
  handleOAuthSuccess
);

// ───── LINKEDIN ─────
router.get(
  "/linkedin",
  passport.authenticate("linkedin")
);

router.get(
  "/linkedin/callback",
  passport.authenticate("linkedin", {
    failureRedirect: `${process.env.FRONTEND_URL}/login?error=linkedin_failed`,
    session: false,
  }),
  handleOAuthSuccess
);

module.exports = router;