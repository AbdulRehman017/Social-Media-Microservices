import logger from "../utils/logger.js"
import Search from "../model/Search.js";
const searchPostController = async(req,res)=>{
    logger.info('Serach endpoint hit ....')
    try {
        const {query}=req.query;
        const result = await Search.find(
            {
            $text:{$search:query}
        },
        {
            score:{$meta:'textScore'}
        }
    ).sort({score:{$meta:'textScore'}}).limit(10)

    res.json(result)
    } catch (error) {
         logger.error("Error while searching post  ", error);
    res.status(500).json({
      success: false,
      message: "Error while search",
    });
    }
}

export {searchPostController}