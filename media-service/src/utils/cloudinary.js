import { v2 as cloudinary } from "cloudinary";
import logger from "./logger.js";
import dotenv from "dotenv";

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_SECRET_KEY,
});

const uploadMediaToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { resource_type: "auto" },
      (error, result) => {
        if (error) {
          logger.error("❌ Error while uploading media to Cloudinary", error);
          return reject(error);
        }
        resolve(result);
      }
    );

    // ✅ always end with a Node.js Buffer
    const chunk = Buffer.isBuffer(file.buffer)
      ? file.buffer
      : Buffer.from(file.buffer);

    uploadStream.end(chunk);
  });
};


const deleteMediaFromCloudinary=async(publicId)=>{
  try {
    const result = await cloudinary.uploader.destroy(publicId)
    logger.info('Media deleted successfully from cloud storage',publicId)
    return result
  } catch (error) {
    logger.error('Error deleting media from cloudinary',error)
    throw error
  }
}

export { uploadMediaToCloudinary , deleteMediaFromCloudinary};
