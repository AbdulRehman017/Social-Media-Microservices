import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import mediaRoutes from './route/mediaRoutes.js'
import errorHandler from './middleware/errorHandler.js'
import logger from './utils/logger.js'
import mongoose from 'mongoose'
import { connectToRabbitMQ, consumeEvent } from './utils/rabbitMq.js'
import { handlePostDeleted } from './eventHandler/media-event-handler.js'
dotenv.config();
const app = express()
const PORT = process.env.PORT||3003;


mongoose.connect(process.env.MONGODB_URI)
.then(()=>logger.info("Connected to mongodb"))
.catch((e)=>logger.error("Mongo connection error",e))


app.use(express.json())
app.use(cors())
app.use(helmet())

app.use((req, res, next) => {
  logger.info(`Recieved ${req.method} request to ${req.url}`);
  logger.info(`Request body, ${req.body} `);
  next();
});

// Homework ip base rate limiting 

app.use('/api/media',mediaRoutes)

app.use(errorHandler)

async function startServer(){
  try {
    await connectToRabbitMQ()
    await consumeEvent('post.deleted',handlePostDeleted)
    app.listen(PORT,()=>{
    logger.info(`Media service running on ${PORT}`)
})
  } catch (error) {
    logger.error('Failed to connect to server', error)
    process.exit(1)
  }
}
startServer()
 
//unhandler promise rejection

process.on('unhandeledRejection',(reason,promise)=>{
   logger.error('Unhandeled Rejection at', promise,"reason",reason)
})