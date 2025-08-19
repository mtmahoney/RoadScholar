import express from 'express'
import { parseBadge } from '../controllers/RoadScholarController.js'

const router = express.Router()

router.route('/badge').post(parseBadge)
export default router
