import express from "express";
import {
  getAgeLimits,
  addAgeLimit,
  updateAgeLimit,
  deleteAgeLimit
} from "../controllers/ageLimitRoutes.js";

const router = express.Router();

router.get("/", getAgeLimits);
router.post("/", addAgeLimit);
router.put("/:id", updateAgeLimit);
router.delete("/:id", deleteAgeLimit);

export default router;
