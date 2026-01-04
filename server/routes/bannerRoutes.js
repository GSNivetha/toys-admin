import express from "express";
import multer from "multer";
import fs from "fs";
import cloudinary from "../config/cloudinary.js";
import { db } from "../config/firebase.js"; // Firestore

const router = express.Router();

const upload = multer({ dest: "uploads/" });

// --------------------
// ADD BANNER
// --------------------
router.post(
  "/add",
  upload.fields([
    { name: "thumb", maxCount: 1 },
    { name: "full", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const thumbFile = req.files?.thumb?.[0];
      const fullFile = req.files?.full?.[0];

      if (!thumbFile || !fullFile) {
        return res.status(400).json({ status: false, message: "Images required" });
      }

      const thumbUpload = await cloudinary.uploader.upload(thumbFile.path, {
        folder: "banners/thumb",
      });

      const fullUpload = await cloudinary.uploader.upload(fullFile.path, {
        folder: "banners/full",
      });

      fs.unlinkSync(thumbFile.path);
      fs.unlinkSync(fullFile.path);

      const docRef = await db.collection("banners").add({
        thumb: thumbUpload.secure_url,
        full: fullUpload.secure_url,
        createdAt: Date.now(),
      });

      res.json({ status: true, id: docRef.id });
    } catch (err) {
      console.error(err);
      res.status(500).json({ status: false, error: err.message });
    }
  }
);

// --------------------
// GET ALL BANNERS
// --------------------
router.get("/all", async (req, res) => {
  const snapshot = await db.collection("banners").orderBy("createdAt", "desc").get();
  const banners = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  res.json({ status: true, banners });
});

// --------------------
// UPDATE BANNER
// --------------------
router.patch(
  "/update/:id",
  upload.fields([
    { name: "thumb", maxCount: 1 },
    { name: "full", maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const updateData = {};

      if (req.files?.thumb) {
        const uploadThumb = await cloudinary.uploader.upload(req.files.thumb[0].path, {
          folder: "banners/thumb",
        });
        fs.unlinkSync(req.files.thumb[0].path);
        updateData.thumb = uploadThumb.secure_url;
      }

      if (req.files?.full) {
        const uploadFull = await cloudinary.uploader.upload(req.files.full[0].path, {
          folder: "banners/full",
        });
        fs.unlinkSync(req.files.full[0].path);
        updateData.full = uploadFull.secure_url;
      }

      await db.collection("banners").doc(req.params.id).update(updateData);

      res.json({ status: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ status: false, error: err.message });
    }
  }
);

// --------------------
// DELETE BANNER
// --------------------
router.delete("/delete/:id", async (req, res) => {
  await db.collection("banners").doc(req.params.id).delete();
  res.json({ status: true });
});

export default router;
