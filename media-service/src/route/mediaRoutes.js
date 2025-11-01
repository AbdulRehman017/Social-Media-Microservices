import express from "express";
import multer from "multer";
import { uploadMedia,getAllMedias } from "../controller/mediaController.js";
import { authenticateRequest } from "../middleware/authMiddleware.js";
import logger from "../utils/logger.js";

const router = express.Router();

/// configure multer for file upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/") || file.mimetype.startsWith("video/")) {
      cb(null, true);
    } else {
      cb(new Error("Only images and videos are allowed"), false);
    }
  },
}).single("file");

/// wrapper to handle multer errors in one place
const handleUpload = (req, res, next) => {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      logger.error("Multer Error while uploading:", err);
      return res.status(400).json({
        message: "Multer error while uploading",
        error: err.message,
      });
    } else if (err) {
      logger.error("Unknown Error while uploading:", err);
      return res.status(400).json({
        message: "Unknown error while uploading",
        error: err.message,
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "No file uploaded",
      });
    }

    next();
  });
};

/// route
router.post("/uploads", authenticateRequest, handleUpload, uploadMedia);

router.get("/get",authenticateRequest,getAllMedias)

export default router;
