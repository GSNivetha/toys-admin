import express from "express";
import multer from "multer";
import cloudinary from "../config/cloudinary.js";
import { db } from "../config/firebase.js";
import fs from "fs";

const router = express.Router();

// Configure multer for temporary file storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "temp/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + '.' + file.originalname.split('.').pop());
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit per file
  }
});

/**
 * ===============================
 * UPLOAD SINGLE IMAGE TO CLOUDINARY
 * ===============================
 */
router.post("/upload-image", upload.single("image"), async (req, res) => {
  try {
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: "products",
    });

    // remove temp file
    fs.unlinkSync(req.file.path);

    res.json({
      status: true,
      url: result.secure_url,
      public_id: result.public_id,
    });
  } catch (error) {
    console.error("IMAGE UPLOAD ERROR:", error);
    res.status(500).json({
      status: false,
      message: "Image upload failed",
    });
  }
});

/**
 * ===============================
 * BULK UPLOAD IMAGES TO CLOUDINARY
 * ===============================
 */
router.post("/upload-images", upload.array("files"), async (req, res) => {
  try {
    const uploadedUrls = [];
    
    for (const file of req.files) {
      try {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "products",
        });
        uploadedUrls.push({
          url: result.secure_url,
          public_id: result.public_id
        });
        fs.unlinkSync(file.path);
      } catch (uploadErr) {
        console.error("Error uploading file:", uploadErr);
      }
    }

    res.json({
      status: true,
      urls: uploadedUrls,
    });
  } catch (error) {
    console.error("BULK UPLOAD ERROR:", error);
    res.status(500).json({
      status: false,
      message: "Image upload failed",
    });
  }
});

/**
 * ===============================
 * ADD PRODUCT
 * ===============================
 */
/**
 * ===============================
 * ADD PRODUCT WITH VARIANTS & IMAGES
 * ===============================
 */
router.post("/add-product", upload.array("files"), async (req, res) => {
  try {
    const {
      name,
      category,
      ageGroup,
      description,
      basePrice,
      discountType,
      discountValue,
      variants: variantsString,
    } = req.body;

    // Validate
    if (!name || !category) {
      return res.status(400).json({
        status: false,
        message: "Name and category are required",
      });
    }

    // Upload all files to Cloudinary
    const uploadedFiles = [];
    for (const file of req.files) {
      try {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "products",
        });
        uploadedFiles.push({
          url: result.secure_url,
          public_id: result.public_id
        });
        fs.unlinkSync(file.path);
      } catch (uploadErr) {
        console.error("Upload error:", uploadErr);
      }
    }

    // Parse variants
    let variants = [];
    if (variantsString) {
      try {
        variants = JSON.parse(variantsString);
        
        // Process variant images - map uploaded files to variants
        const fileMap = {};
        req.body.fileIndexes = JSON.parse(req.body.fileIndexes || '{}');
        
        // Associate uploaded files with their positions
        Object.entries(req.body.fileIndexes).forEach(([key, index]) => {
          if (uploadedFiles[index]) {
            fileMap[key] = uploadedFiles[index].url;
          }
        });

        // Update variant images with actual URLs
        variants = variants.map((variant, vIndex) => {
          if (variant.useImage && variant.images) {
            const updatedImages = variant.images.map((img, imgIndex) => {
              const key = `v${vIndex}-i${imgIndex}`;
              return fileMap[key] || img; // Use uploaded URL or existing URL
            });
            return { ...variant, images: updatedImages };
          }
          return variant;
        });
      } catch (e) {
        console.error("Error parsing variants:", e);
      }
    }

    // Create product
    const productRef = await db.collection("products").add({
      name,
      category,
      ageGroup,
      description,
      basePrice: Number(basePrice) || 0,
      discountType: discountType || "%",
      discountValue: Number(discountValue) || 0,
      images: uploadedFiles.map(f => f.url), // Main images
      variants,
      status: "active",
      createdAt: new Date(),
    });

    return res.json({
      status: true,
      message: "Product added successfully",
      productId: productRef.id,
    });

  } catch (error) {
    console.error("ADD PRODUCT ERROR:", error);
    res.status(500).json({
      status: false,
      message: "Server error",
    });
  }
});

/**
 * ===============================
 * GET ALL PRODUCTS
 * ===============================
 */
router.get("/all", async (req, res) => {
  try {
    const snapshot = await db
      .collection("products")
      .orderBy("createdAt", "desc")
      .get();

    const products = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    res.json({
      status: true,
      products,
    });
  } catch (err) {
    res.status(500).json({
      status: false,
      error: err.message,
    });
  }
});

/**
 * ===============================
 * GET PRODUCT BY ID
 * ===============================
 */
router.get("/:id", async (req, res) => {
  try {
    const doc = await db.collection("products").doc(req.params.id).get();

    if (!doc.exists) {
      return res.json({
        status: false,
        message: "Product not found",
      });
    }

    res.json({
      status: true,
      product: { id: doc.id, ...doc.data() },
    });
  } catch (err) {
    res.status(500).json({
      status: false,
      error: err.message,
    });
  }
});

/**
 * ===============================
 * UPDATE PRODUCT WITH FILE UPLOAD SUPPORT
 * ===============================
 */

/**
 * ===============================
 * UPDATE PRODUCT WITH VARIANTS & IMAGES
 * ===============================
 */
router.put("/update/:id", upload.array("files"), async (req, res) => {
  try {
    const {
      name,
      category,
      ageGroup,
      description,
      basePrice,
      discountType,
      discountValue,
      existingImages: existingImagesString,
      variants: variantsString,
      fileIndexes: fileIndexesString,
    } = req.body;

    // Validate
    if (!name || !category || !ageGroup) {
      return res.status(400).json({
        status: false,
        error: "Name, category, and age group are required"
      });
    }

    // Get existing product to preserve existing images
    const productRef = db.collection("products").doc(req.params.id);
    const productDoc = await productRef.get();
    
    if (!productDoc.exists) {
      return res.status(404).json({
        status: false,
        error: "Product not found"
      });
    }

    const existingProduct = productDoc.data();

    // Parse existing images
    let existingImages = [];
    if (existingImagesString) {
      try {
        existingImages = JSON.parse(existingImagesString);
      } catch (e) {
        console.error("Error parsing existing images:", e);
        existingImages = existingProduct.images || [];
      }
    } else {
      existingImages = existingProduct.images || [];
    }

    // Upload new files to Cloudinary
    const uploadedFiles = [];
    for (const file of req.files) {
      try {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "products",
        });
        uploadedFiles.push({
          url: result.secure_url,
          public_id: result.public_id
        });
        fs.unlinkSync(file.path);
      } catch (uploadErr) {
        console.error("Upload error:", uploadErr);
      }
    }

    // Create file map for variant images
    const fileMap = {};
    if (fileIndexesString) {
      try {
        const fileIndexes = JSON.parse(fileIndexesString);
        Object.entries(fileIndexes).forEach(([key, index]) => {
          if (uploadedFiles[index]) {
            fileMap[key] = uploadedFiles[index].url;
          }
        });
      } catch (e) {
        console.error("Error parsing file indexes:", e);
      }
    }

    // Parse and process variants
    let variants = [];
    if (variantsString) {
      try {
        variants = JSON.parse(variantsString);
        
        // Process each variant's images
        variants = variants.map((variant, vIndex) => {
          let variantImages = [];
          
          if (variant.useImage && variant.images && Array.isArray(variant.images)) {
            variantImages = variant.images.map((img, imgIndex) => {
              // If it's an object with a url property
              if (img && typeof img === 'object' && img.url) {
                // Check if it's a new file (has file key)
                if (img.fileKey) {
                  const key = img.fileKey;
                  return fileMap[key] || img.url;
                }
                return img.url;
              }
              // If it's already a URL string
              if (typeof img === 'string' && img.startsWith('http')) {
                return img;
              }
              return null;
            }).filter(url => url !== null);
          }
          
          return {
            id: variant.id || `variant-${vIndex}-${Date.now()}`,
            type: variant.type || "Color",
            value: variant.value || "",
            useImage: variant.useImage || false,
            images: variantImages
          };
        });
      } catch (e) {
        console.error("Error parsing variants:", e);
        variants = existingProduct.variants || [];
      }
    }

    // Combine all images (existing + newly uploaded main images)
    const allImages = [
      ...existingImages.filter(url => url && typeof url === 'string'),
      ...uploadedFiles.filter((_, index) => {
        // Only include files not used in variants
        const usedInVariants = Object.values(fileMap).includes(uploadedFiles[index]?.url);
        return !usedInVariants;
      }).map(f => f.url)
    ];

    // Update product
    await productRef.update({
      name,
      category,
      ageGroup,
      description: description || "",
      basePrice: Number(basePrice) || 0,
      discountType: discountType || "%",
      discountValue: Number(discountValue) || 0,
      images: allImages,
      variants,
      updatedAt: new Date(),
    });

    res.json({
      status: true,
      message: "Product updated successfully",
    });

  } catch (err) {
    console.error("UPDATE ERROR:", err);
    res.status(500).json({
      status: false,
      error: err.message || "Failed to update product",
    });
  }
});
/**
 * ===============================
 * DELETE PRODUCT
 * ===============================
 */
router.delete("/delete/:id", async (req, res) => {
  try {
    const ref = db.collection("products").doc(req.params.id);
    const doc = await ref.get();

    if (!doc.exists) {
      return res.status(404).json({
        status: false,
        message: "Product not found",
      });
    }

    // Optional: Delete images from Cloudinary
    const product = doc.data();
    if (product.images && Array.isArray(product.images)) {
      for (const imageUrl of product.images) {
        // Extract public_id from URL if needed
        // await cloudinary.uploader.destroy(publicId);
      }
    }

    await ref.delete();

    res.json({
      status: true,
      message: "Product deleted successfully",
    });
  } catch (err) {
    res.status(500).json({
      status: false,
      error: err.message,
    });
  }
});

/**
 * ===============================
 * SIMPLIFIED UPDATE PRODUCT
 * ===============================
 */
router.put("/simple-update/:id", upload.array("files"), async (req, res) => {
  try {
    console.log("Simple update request received for product:", req.params.id);
    
    // Get form data
    const formData = req.body;
    const files = req.files || [];
    
    console.log("Form fields:", Object.keys(formData));
    console.log("Files count:", files.length);

    // Get existing product
    const productRef = db.collection("products").doc(req.params.id);
    const productDoc = await productRef.get();
    
    if (!productDoc.exists) {
      return res.status(404).json({
        status: false,
        error: "Product not found"
      });
    }

    const existingProduct = productDoc.data();

    // Parse existing images
    let existingImages = [];
    if (formData.existingImages) {
      try {
        existingImages = JSON.parse(formData.existingImages);
      } catch (e) {
        console.error("Error parsing existing images:", e);
        existingImages = existingProduct.images || [];
      }
    } else {
      existingImages = existingProduct.images || [];
    }

    // Upload new files to Cloudinary
    const uploadedUrls = [];
    for (const file of files) {
      try {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "products",
        });
        uploadedUrls.push(result.secure_url);
        fs.unlinkSync(file.path);
      } catch (uploadErr) {
        console.error("Upload error:", uploadErr);
      }
    }

    // Parse variants
    let variants = [];
    if (formData.variants) {
      try {
        variants = JSON.parse(formData.variants);
        
        // Process variant images
        variants = variants.map(variant => {
          const processedVariant = {
            id: variant.id || Date.now() + Math.random(),
            type: variant.type || "Color",
            value: variant.value || "",
            useImage: variant.useImage || false,
            images: []
          };
          
          if (variant.useImage && variant.images && Array.isArray(variant.images)) {
            // Filter out blob URLs and empty ones
            processedVariant.images = variant.images
              .map(img => {
                // Handle both string URLs and objects
                if (typeof img === 'string') {
                  return img.startsWith('http') ? img : null;
                } else if (img && typeof img === 'object') {
                  return img.url && img.url.startsWith('http') ? img.url : null;
                }
                return null;
              })
              .filter(url => url !== null);
          }
          
          return processedVariant;
        });
      } catch (e) {
        console.error("Error parsing variants:", e);
        variants = existingProduct.variants || [];
      }
    }

    // Combine all images
    const allImages = [...existingImages, ...uploadedUrls];

    // Update product
    await productRef.update({
      name: formData.name || existingProduct.name,
      category: formData.category || existingProduct.category,
      ageGroup: formData.ageGroup || existingProduct.ageGroup,
      description: formData.description || existingProduct.description || "",
      basePrice: Number(formData.basePrice) || existingProduct.basePrice || 0,
      discountType: formData.discountType || existingProduct.discountType || "%",
      discountValue: Number(formData.discountValue) || existingProduct.discountValue || 0,
      images: allImages,
      variants: variants,
      updatedAt: new Date(),
    });

    res.json({
      status: true,
      message: "Product updated successfully",
    });

  } catch (err) {
    console.error("UPDATE ERROR:", err);
    res.status(500).json({
      status: false,
      error: err.message || "Failed to update product",
    });
  }
});

/**
 * ===============================
 * UPDATE STATUS
 * ===============================
 */
router.patch("/update-status/:id", async (req, res) => {
  try {
    const { status } = req.body;

    await db.collection("products").doc(req.params.id).update({ status });

    res.json({
      status: true,
      message: "Product status updated",
    });
  } catch (err) {
    res.status(500).json({
      status: false,
      error: err.message,
    });
  }
});

export default router;