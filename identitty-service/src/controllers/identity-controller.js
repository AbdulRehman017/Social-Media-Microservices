const User = require('../models/User')
const logger = require('../utils/logger')
const { validateRegistration, validateLoggin } = require('../utils/Validation')
const generateTokens = require('../utils/generateTokens')
const RefresghToken = require('../models/RefreshToken')

// user registration
const registerUser = async (req, res) => {
  logger.info('Registration endpoint hit .......')
  try {
    // validate input
    const { error } = validateRegistration(req.body)
    if (error) {
      logger.warn('Validation error: ' + error.details[0].message)
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      })
    }

    const { email, password, username } = req.body

    // check if user already exists
    let user = await User.findOne({ $or: [{ email }, { username }] })
    if (user) {
      logger.warn('User already exists with email/username')
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email or username',
      })
    }

    // create user
    user = new User({ username, email, password })
    await user.save()
    logger.info(`User saved successfully: ${user._id}`)

    // generate tokens
    const { accessToken, refreshToken } = await generateTokens(user)

    return res.status(201).json({
      success: true,
      message: 'User registered successfully!',
      accessToken,
      refreshToken,
    })
  } catch (error) {
    logger.error('Registration error occurred: ' + error.message, error)
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    })
  }




}


///login user

const loginUser=async(req,res)=>{
  logger.info('login endpoint hit.......')
  try {
    const {error}=validateLoggin(req.body)
      if (error) {
      logger.warn('Validation error: ' + error.details[0].message)
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      })
    }

    const {email,password}=req.body;
    const user = await User.findOne({email})

    if(!user){
      logger.warn('Invalid user')
      return res.status(400).json({
        success:false,
        message:'Invalid credential'
      })
    }

    ///user valid password or not
    
    const isValidPassword = await user.comparedPassword(password);

        if(!isValidPassword){
      logger.warn('Invalid Password')
      return res.status(400).json({
        success:false,
        message:'Invalid Password'
      })
    }

    const {accessToken,refreshToken}= await generateTokens(user);

    res.json({
      accessToken,
      refreshToken,
      userId:user?._id
    })
  } catch (error) {
    logger.error('Loggin error occurred: ' + error.message, error)
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    })
  }
}


//RefreshToken

const refreshTokenUser=async(req,res)=>{
  logger.info("Refresh token endpoint hit...")
    try {
      const {refreshToken}=req.body;
      if(!refreshToken){
        logger.warn('Refresh token missing')
        return res.status(400).json({
        success:false,
        message:'Refresh token missing'
      })
      }
      
       const storedToken = await  RefresghToken.findOne({token:refreshToken})
       if(!storedToken || storedToken.expiresAt < new Date() ){
         logger.warn('Invalid or expired refresh token')
         res.status(401).json({
          success:false,
          message:`Invalid or expired refreshtoken`
         })
       }

       const user = await User.findById(storedToken.user);
       if(!user){
        logger.warn('User not found')
         res.status(401).json({
          success:false,
          message:`User not found`
         })
       }

       const {accessToken:newAccessToken,refreshToken:newRefreshToken}=await generateTokens(user);
       // delete the old refresh token

       await RefresghToken.deleteOne({_id:storedToken?._id})

       res.json({
        accessToken:newAccessToken,
        refreshToken:newRefreshToken
       })

    } catch (error) {
      logger.error('Refresh token error occurred: ' + error.message, error)
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    })
    }
}

///Logout User

const logoutUser=async(req,res)=>{
  logger.info("Logout hit.....");
  try {
    const {refreshToken} = req.body;
    if(!refreshToken){
        logger.warn('Refresh token missing')
        return res.status(400).json({
        success:false,
        message:'Refresh token missing'
      })
      }

    await RefresghToken.findOne({token:refreshToken});
    logger.info('Refresh Token deleted for logout')
    res.json({
      success:true,
      message:'Logged out successfully'
    })
  } catch (error) {
    
      logger.error('Error while logging out: ' + error.message, error)
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    })
  }
}
module.exports = { registerUser ,loginUser,refreshTokenUser,logoutUser}
