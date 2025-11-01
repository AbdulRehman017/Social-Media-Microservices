const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const RefreshToken = require("../models/RefreshToken"); // import model

const generateTokens = async (user) => {
  // 1. Access token
  const accessToken = jwt.sign(
    {
      userId: user._id,
      username: user.username,
    },
    process.env.JWT_SECRET,
    { expiresIn: "60m" }
  );

  // 2. Refresh token
  const refreshTokenValue = crypto.randomBytes(40).toString("hex");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

  // 3. Save refresh token in MongoDB
  await RefreshToken.create({
    token: refreshTokenValue,
    user: user._id,
    expiresAt,
  });

  return { accessToken, refreshToken: refreshTokenValue };
};

module.exports = generateTokens;
