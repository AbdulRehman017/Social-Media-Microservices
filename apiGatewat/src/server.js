require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const Redis = require("ioredis");
const proxy = require("express-http-proxy");
const { rateLimit } = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");

const logger = require("./utils/logger");
const errorHandler = require("./middleware/errorHandler");
const validateToken = require("./middleware/authMiddleware");

const app = express();
const PORT = process.env.PORT || 3000;

// ----------------------------
// Redis Client
// ----------------------------
const redisClient = new Redis(process.env.REDIS_URL);

// ----------------------------
// Middleware
// ----------------------------
app.use(helmet()); // secure headers
app.use(cors()); // cross-origin
app.use(express.json({ strict: true })); // JSON parsing

// Request logger
app.use((req, res, next) => {
  logger.info(`➡️  ${req.method} ${req.url}`);

  if (req.body && Object.keys(req.body).length > 0) {
    logger.info(`📝 Body: ${JSON.stringify(req.body)}`);
  }

  next();
});

// ----------------------------
// Rate Limiting (global)
// ----------------------------
const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit each IP
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`⚠️ Rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({ success: false, message: "Too many requests" });
  },
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
  }),
});

app.use(rateLimiter);

// ----------------------------
// Proxy Options
//setting up proxy  for our identity service

// ----------------------------
const identityProxyOptions = {
  proxyReqPathResolver: (req) => {
    // Rewrite /v1/auth/* → /api/auth/*
    return req.originalUrl.replace(/^\/v1\/auth/, "/api/auth");
  },
  proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
    proxyReqOpts.headers["Content-Type"] = "application/json";
    return proxyReqOpts;
  },
  userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
    logger.info(
      `✅ Identity Service responded with status ${proxyRes.statusCode}`
    );
    return proxyResData;
  },
  proxyErrorHandler: (err, res, next) => {
    logger.error(`❌ Proxy error: ${err.message}`);
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  },
};

// ----------------------------
// Routes
// ----------------------------

// Identity Service routes
app.use(
  "/v1/auth",
  proxy(process.env.IDENTITY_SERVICE_URL, identityProxyOptions)
);

//setting up proxy  for our post service

const postProxyOptions = {
  proxyReqPathResolver: (req) => {
    // Rewrite /v1/posts/* → /api/posts/*
    return req.originalUrl.replace(/^\/v1\/posts/, "/api/posts");
  },
  proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
    proxyReqOpts.headers["Content-Type"] = "application/json";
    if (srcReq.user) {
      proxyReqOpts.headers["x-user-id"] = srcReq.user.userId;
    }
    return proxyReqOpts;
  },
  userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
    logger.info(`✅ Post Service responded with status ${proxyRes.statusCode}`);
    return proxyResData;
  },
  proxyErrorHandler: (err, res, next) => {
    logger.error(`❌ Proxy error: ${err.message}`);
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  },
};

app.use(
  "/v1/posts",
  validateToken,
  proxy(process.env.POST_SERVICE_URL, postProxyOptions)
);

//setting up proxy  for our media service
const mediaProxyOptions = {
  proxyReqPathResolver: (req) => {
    // Rewrite /v1/posts/* → /api/posts/*
    return req.originalUrl.replace(/^\/v1\/media/, "/api/media");
  },
  proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
    // if (srcReq.user) {
    proxyReqOpts.headers["x-user-id"] = srcReq.user.userId;
    // }
    if (!srcReq.headers["content-type"].startsWith("multipart/form-data")) {
      proxyReqOpts.headers["Content-Type"] = "application/json";
    }
    return proxyReqOpts;
  },
  userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
    logger.info(
      `✅ Media Service responded with status ${proxyRes.statusCode}`
    );
    return proxyResData;
  },
  proxyErrorHandler: (err, res, next) => {
    logger.error(`❌ Proxy error: ${err.message}`);
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  },

  parseReqBody: false,
};

app.use(
  "/v1/media",
  validateToken,
  proxy(process.env.MEDIA_SERVICE_URL, mediaProxyOptions)
);

//setting up proxy  for our search service
const searchProxyOptions = {
  proxyReqPathResolver: (req) => {
    // Rewrite /v1/search/* → /api/search/*
    return req.originalUrl.replace(/^\/v1\/search/, "/api/search");
  },

  proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
    // Add user ID if available
    if (srcReq.user?.userId) {
      proxyReqOpts.headers["x-user-id"] = srcReq.user.userId;
    }

    // Safely handle headers for requests with a body
    if (["POST", "PUT", "PATCH"].includes(srcReq.method)) {
      const headers = srcReq.headers || {};
      const contentType = headers["content-type"];

      // Only set Content-Type if it's missing or not multipart
      if (!contentType || !contentType.startsWith("multipart/form-data")) {
        proxyReqOpts.headers["Content-Type"] = "application/json";
      }
    }

    return proxyReqOpts;
  },

  userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
    logger.info(`✅ Search Service responded with status ${proxyRes.statusCode}`);
    return proxyResData;
  },

  proxyErrorHandler: (err, res, next) => {
    logger.error(`❌ Proxy error: ${err.message}`);
    res.status(500).json({
      message: "Internal server error",
      error: err.message,
    });
  },

  parseReqBody: false,
};


app.use(
  "/v1/search",
  validateToken,
  proxy(process.env.SEARCH_SERVICE_URL, searchProxyOptions)
);

// ----------------------------
// Error Handler
// ----------------------------
app.use(errorHandler);

// ----------------------------
// Start Server
// ----------------------------
app.listen(PORT, () => {
  logger.info(`🚀 API Gateway running on port ${PORT}`);
  logger.info(`➡️ Identity Service: ${process.env.IDENTITY_SERVICE_URL}`);
  logger.info(`➡️ post  Service: ${process.env.POST_SERVICE_URL}`);
  logger.info(`➡️ media  Service: ${process.env.MEDIA_SERVICE_URL}`);
  logger.info(`➡️ search  Service: ${process.env.SEARCH_SERVICE_URL}`);

  logger.info(`🛠 Redis: ${process.env.REDIS_URL}`);
});
