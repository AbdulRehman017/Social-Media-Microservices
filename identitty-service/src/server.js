const mongoose = require("mongoose");
const express = require("express");
const helmet = require("helmet");
const app = express();
const cors = require("cors");
const errorHandler=require('./middleware/errorHandler')
const { RateLimiterRedis } = require("rate-limiter-flexible");
const Redis = require("ioredis");
const routes = require('./routes/identity-service')
const {RedisStore}=require('rate-limit-redis')
const { rateLimit } = require("express-rate-limit");
require("dotenv").config();
const logger = require("./utils/logger");

//connect to mongoDb
const PORT=process.env.PORT || 3001
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => logger.info("Connected to mongodb"))
  .catch((e) => logger.error("Mongo connection error", e));
const redisClient = new Redis(process.env.REDIS_URL);
//middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  logger.info(`Recieved ${req.method} request to ${req.url}`);
  logger.info(`Request body, ${req.body} `);
  next();
});

//DDOS protection and ratelimiting
const rateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  keyPrefix: "middleware",
  points: 10,
  duration: 1,
});

app.use((req, res, next) => {
  rateLimiter
    .consume(req.ip)
    .then(() => next())
    .catch(() => {
      logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
      res.status(429).json({ success: false, message: "Too many request" });
    });
});

//Ip base rate limiting for sensitive endpoints

const sensitiveEndPointsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Sensitive endpoint rate limit exeeded for IP:${req.ip}`);
    res.status(429).json({ success: false, message: "Too many request" });
  },
  store:new RedisStore({
    sendCommand:(...args)=>redisClient.call(...args)
  })
});


//Apply this sensitiveEndPointsLimiter to our routes
app.use('/api/auth/register',sensitiveEndPointsLimiter)

//Routes
app.use('/api/auth',routes)

//error Handler
app.use(errorHandler)


app.listen(PORT,()=>{
    logger.info(`Identity service running on ${PORT}`)
})

//unhandler promise rejection

process.on('unhandeledRejection',(reason,promise)=>{
   logger.error('Unhandeled Rejection at', promise,"reason",reason)
})