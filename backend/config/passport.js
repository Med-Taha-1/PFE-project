const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const User = require("../models/User");

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${process.env.BACKEND_URL || "http://localhost:3000"}/api/oauth/google/callback`
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // Check if user already exists
        let user = await User.findOne({
          email: profile.emails[0].value,
        });

        if (user) {
          // User exists, return them
          return done(null, user);
        }

        // User doesn't exist - store profile temporarily but don't create user yet
        // Return the profile data so the frontend can show confirmation page
        const oauthProfile = {
          displayName: profile.displayName,
          email: profile.emails[0].value,
          googleId: profile.id,
          profilePicture: profile.photos && profile.photos[0] ? profile.photos[0].value : null,
          provider: "google"
        };

        return done(null, oauthProfile);
      } catch (err) {
        return done(err, null);
      }
    }
  )
);

// Session serialization
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Session deserialization
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

module.exports = passport;