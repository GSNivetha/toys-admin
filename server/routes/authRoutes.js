import express from "express";
import fetch from "node-fetch"; // ES Module fetch

const router = express.Router();

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const response = await fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=YOUR_FIREBASE_API_KEY",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      }
    );

    const data = await response.json();

    if (data.error) {
      return res.status(400).json({
        success: false,
        message: data.error.message,
      });
    }

    res.json({
      success: true,
      token: data.idToken,
      refreshToken: data.refreshToken,
      user: data,
    });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
