import { uploadMediaToCloudinary } from "../utils/cloudinary.js";
import logger from "../utils/logger.js";
import Media from "../model/Media.js";

const uploadMedia = async (req, res) => {
  logger.info("Starting media upload");

  try {
    if (!req.file) {
      logger.error("No file found. Please add a file and try again!");
      return res.status(400).json({
        success: false,
        message: "No file found. Please add a file and try again!",
      });
    }

    const { originalname, mimetype } = req.file;
    const userId = req.user.userId;

    logger.info(`File details: name=${originalname}, type=${mimetype}`);
    logger.info("Uploading to Cloudinary...");

    // ✅ pass the whole file object
    const cloudinaryUploadResult = await uploadMediaToCloudinary(req.file);

    logger.info(`✅ Cloudinary upload success. Public ID: ${cloudinaryUploadResult.public_id}`);

    const newlyCreatedMedia = new Media({
      publicId: cloudinaryUploadResult.public_id,
      originalName: originalname,
      mimeType: mimetype,
      url: cloudinaryUploadResult.secure_url,
      userId,
    });

    await newlyCreatedMedia.save();

    res.status(201).json({
      success: true,
      mediaId: newlyCreatedMedia.id,
      url: newlyCreatedMedia.url,
      message: "Media upload successful",
    });
  } catch (error) {
    logger.error("❌ Error uploading media", error);
    return res.status(500).json({
      success: false,
      message: "Error uploading media",
    });
  }
};

const getAllMedias = async(req,res) =>{
  try {

    const result =  await Media.find({})
    res.json({result})
    
  } catch (error) {
      logger.error("❌ Error Fetching media", error);
    return res.status(500).json({
      success: false,
      message: "Error Fetching media",
    });
  }
}
export { uploadMedia , getAllMedias};
