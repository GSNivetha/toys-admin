import express from "express";
import verifyToken from "../verifyToken.js";

const router = express.Router();

// Protected route
router.get("/data", verifyToken, (req, res) => {
  res.json({
    message: "This is protected data",
    user: req.user,
  });
});

export default router;
