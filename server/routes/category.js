import express from "express";
import { db } from "../config/firebase.js";
import cloudinary from "../config/cloudinary.js";

const router = express.Router();

/* ============================
   CREATE / ADD CATEGORY
============================ */
router.post("/add", async (req, res) => {
  try {
    const { name, icon, iconPublicId, ageGroup, visible } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Category name is required." });
    }

    if (!icon || !iconPublicId) {
      return res.status(400).json({ error: "Category icon is required." });
    }

    // Generate document ID
    const docId = name.trim().toLowerCase().replace(/\s+/g, "_");

    const docRef = db.collection("categories").doc(docId);
    const docSnap = await docRef.get();

    if (docSnap.exists) {
      return res.status(400).json({ error: "Category already exists." });
    }

    await docRef.set({
      name: name.trim(),
      icon,                 // Cloudinary URL
      iconPublicId,         // Cloudinary public_id
      ageGroup: ageGroup || null,
      visible: visible ?? true,
      createdAt: new Date(),
    });

    res.json({ success: true, message: "Category added successfully!" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/* ============================
   GET ALL CATEGORIES
============================ */
router.get("/", async (req, res) => {
  try {
    const snapshot = await db.collection("categories").orderBy("createdAt", "desc").get();

    const categories = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/* ============================
   UPDATE CATEGORY
============================ */
router.put("/update/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, icon, iconPublicId, ageGroup, visible } = req.body;

    const docRef = db.collection("categories").doc(id);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return res.status(404).json({ error: "Category not found." });
    }

    const oldData = docSnap.data();

    /* If icon is changed → delete old image */
    if (iconPublicId && oldData.iconPublicId !== iconPublicId) {
      await cloudinary.uploader.destroy(oldData.iconPublicId);
    }

    await docRef.update({
      name: name ?? oldData.name,
      icon: icon ?? oldData.icon,
      iconPublicId: iconPublicId ?? oldData.iconPublicId,
      ageGroup: ageGroup ?? oldData.ageGroup,
      visible: visible ?? oldData.visible,
      updatedAt: new Date(),
    });

    res.json({ success: true, message: "Category updated successfully!" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/* ============================
   DELETE CATEGORY
============================ */
router.delete("/delete/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const docRef = db.collection("categories").doc(id);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return res.status(404).json({ error: "Category not found." });
    }

    const { iconPublicId } = docSnap.data();

    /* Delete image from Cloudinary */
    if (iconPublicId) {
      await cloudinary.uploader.destroy(iconPublicId);
    }

    await docRef.delete();

    res.json({ success: true, message: "Category deleted successfully!" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
