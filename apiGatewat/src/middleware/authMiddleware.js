const logger = require("../utils/logger.js");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");
dotenv.config();

const validateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Expecting "Bearer <token>"

  if (!token) {
    logger.warn("Access attempt without token!");
    return res.status(401).json({
      message: "Authentication required",
      success: false,
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      logger.warn("Invalid or expired token!");
      return res.status(401).json({
        message: "Invalid or expired token",
        success: false,
      });
    }

    req.user = user; // attach decoded payload
    next();
  });
};

module.exports = validateToken;
