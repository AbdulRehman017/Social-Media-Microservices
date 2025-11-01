import Search from "../model/Search.js";
import logger from "../utils/logger.js";

const handlePostCreated = async (event) => {
  console.log(event, "Event");
  try {
    const newSearchPost = new Search({
      postId: event.postId,
      userId: event.userId,
      content: event.content,
      createdAt: event.createdAt,
    });

    await newSearchPost.save();

    logger.info(
      `Searh post created: ${event.postId}, ${newSearchPost._id.toString()}`
    );
  } catch (error) {
    logger.error(error, "Error Handling post creation event");
  }
};

async function handlePostDeleted(event) {
  try {
    await Search.findOneAndDelete({postId:event.postId})
    logger.info(`Searh post deleted: ${event.postId}`)
  } catch (error) {
    logger.error(error, "Error Handling post deletion event");
  }
}

export { handlePostCreated,handlePostDeleted};
