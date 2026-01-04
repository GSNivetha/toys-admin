import express from "express";
import cloudinary from "../config/cloudinary.js";
import multer from "multer";

const router = express.Router();

// MEMORY STORAGE (no temp files)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// --------------------------------------
// CATEGORY ICON IMAGE UPLOAD
// field name: file
// --------------------------------------
router.post("/image", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ status: false, error: "No file uploaded" });
    }

    const base64Image = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

    const result = await cloudinary.uploader.upload(base64Image, {
      folder: "categories/icons",
    });

    res.json({
      status: true,
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (err) {
    console.error("CATEGORY IMAGE UPLOAD ERROR:", err);
    res.status(500).json({ status: false, error: "Image upload failed" });
  }
});

// --------------------------------------
// PRODUCT IMAGE UPLOAD
// field name: image
// --------------------------------------
router.post("/product-image", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ status: false, error: "No image provided" });
    }

    const base64Image = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

    const result = await cloudinary.uploader.upload(base64Image, {
      folder: "products",
    });

    res.json({
      status: true,
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (err) {
    console.error("PRODUCT IMAGE UPLOAD ERROR:", err);
    res.status(500).json({ status: false, error: "Image upload failed" });
  }
});



export default router;
