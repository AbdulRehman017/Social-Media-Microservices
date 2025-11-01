import express from 'express'
import {searchPostController} from '../controller/Search-Controller.js'
import {authenticateRequest} from '../middleware/authMiddleware.js'

const router = express.Router();

router.use(authenticateRequest)

router.get("/post",searchPostController)

export default router