import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import Redis from "ioredis";
import cors from "cors";
import helmet from "helmet";
import errorHandler from "./middleware/errorHandler.js";
import logger from "./utils/logger.js";
import { connectToRabbitMQ, consumeEvent } from "./utils/rabbitMq.js";
import searchRoutes from "./route/search-routes.js";
import { handlePostCreated, handlePostDeleted } from "./eventHandler/media-event-handler.js";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3004;

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => logger.info("Connected to mongodb"))
  .catch((e) => logger.error("Mongo connection error", e));

app.use(express.json());
app.use(cors());
app.use(helmet());

app.use((req, res, next) => {
  logger.info(`Recieved ${req.method} request to ${req.url}`);
  logger.info(`Request body, ${req.body} `);
  next();
});

// Homework ip base rate limiting
//Homework add redis caching pass redis client as a part of your request and then implement redis caching
app.use("/api/search", searchRoutes);

app.use(errorHandler);

async function startServer() {
  try {
    await connectToRabbitMQ();
    //consume or subscribe the event
    await consumeEvent("post.created", handlePostCreated);
    await consumeEvent("post.deleted", handlePostDeleted);
    app.listen(PORT, () => {
      logger.info(` service running on ${PORT}`);
    });
  } catch (error) {
    logger.error("Failed to start search service", error);
    process.exit(1);
  }
}
startServer();

//unhandler promise rejection

process.on("unhandeledRejection", (reason, promise) => {
  logger.error("Unhandeled Rejection at", promise, "reason", reason);
});
