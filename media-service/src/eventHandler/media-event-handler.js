import Media from "../model/Media.js";
import { deleteMediaFromCloudinary } from "../utils/cloudinary.js";
import logger from "../utils/logger.js";

const handlePostDeleted = async (event) => {
  console.log(event, "Event");
  const { postId, mediaIds } = event;
  try {
    const mediaToDelete = await Media.find({ _id: { $in: mediaIds } });
    for(const media of mediaToDelete){
        await deleteMediaFromCloudinary(media.publicId)
        await Media.findByIdAndDelete(media?._id)

        logger.info(`Deleted media ${media?._id} associated with  this deleted post ${postId} `)
    }

  
    logger.info(`Process deletion of media for post id ${postId}`)
  } catch (error) {
    logger.error(e, "Error occur while media deletion");
  }
};

export { handlePostDeleted };
