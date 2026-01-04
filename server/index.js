import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";

import categoryRoutes from "./routes/category.js";
import authRoutes from "./routes/authRoutes.js";
import secureRoute from "./routes/secureRoute.js";
import ageLimitRoutes from "./routes/ageLimitRoutes.js";
import productRoute from "./routes/productRoute.js";
import bannerRoutes from "./routes/bannerRoutes.js";
import imageRoutes from "./routes/image.js";
import uploadRoutes from "./routes/upload.js";

dotenv.config();

const app = express();

// CORS + Body Parser
app.use(cors({
  origin: 'http://localhost:3000', // Your React app URL
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));  // 🔥 REQUIRED for multer

// Make uploads folder accessible
app.use("/uploads", express.static("uploads"));   // 🔥 REQUIRED to view images

// Routes
app.use("/category", categoryRoutes);
app.use("/api/auth", authRoutes);
app.use("/secure", secureRoute);
app.use("/api/age-limits", ageLimitRoutes);
app.use("/api/products", productRoute);
app.use("/api/banners", bannerRoutes);
app.use("/api/image", imageRoutes);
app.use("/api/upload", uploadRoutes);


// Server Start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
