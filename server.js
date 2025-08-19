import express from 'express'
import dotenv from 'dotenv'
import morgan from 'morgan'
import RoadScholarRoutes from './routes/RoadScholarRoutes.js'
import { errorHandler, notFound } from './middleware/errorMiddleware.js'
import bodyParser from 'body-parser'
import xmlparser from 'express-xml-bodyparser'
import helmet from 'helmet'
import fs from 'fs'
import path, { join } from 'path'
import cors from 'cors'
import { mkdir } from 'fs/promises'
import {
  rateLimiterUsingThirdParty,
  rateLimiterForLogin,
} from './middleware/rateLimiter.js'

dotenv.config()

async function makeDirectory() {
  const sessionFolder = join(process.cwd(), 'sessions')
  let dirCreation
  if (!fs.existsSync(sessionFolder)) {
    dirCreation = await mkdir(sessionFolder, { recursive: true })
  }
  console.log(dirCreation)
  return dirCreation
}

makeDirectory().catch(console.error)

const app = express()
app.use(
  cors(
    process.env.NODE_ENV === 'production'
      ? {}
      : {
          origin: '*',
        }
  )
)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'))
}
const __dirname = path.resolve()
app.use(bodyParser.urlencoded({ limit: '200mb', extended: true }))
app.use(bodyParser.json({ limit: '200mb', extended: true }))
app.use(bodyParser.text())

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1) // trust first proxy
  //sess.cookie.secure = true // serve secure cookies
}

app.use(xmlparser())
app.use(helmet())
app.use(`/api/v1/rs`, RoadScholarRoutes)
app.use(bodyParser.text())

if (process.env.NODE_ENV === 'production') {
  const __dirname = path.resolve()
  app.use(express.static(path.join(__dirname, '/webstore/build')))

  app.get('*', (req, res) =>
    res.sendFile(path.resolve(__dirname, 'webstore', 'build', 'index.html'))
  )
}

app.use(notFound)

app.use(errorHandler)
app.use(function (err, _req, res, _next) {
  res.type('text/plain')
  res.status(500)
  res.send('500 Server Error')
})
// declare next to move program to next process
app.use(rateLimiterUsingThirdParty)
app.listen(process.env.SERVER_PORT, () =>
  console.log(
    `Server running in ${process.env.NODE_ENV} mode on port ${process.env.SERVER_PORT}`
  )
)
