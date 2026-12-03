import express from 'express'
import cors from 'cors'
import 'dotenv/config' 
import connectDB from './config/mongodb.js'
import connectCloudinary from './config/cloudinary.js'
import userRouter from './routes/userRoute.js'
import barmanRouter from './routes/barmanRoute.js'
import productRouter from './routes/productRoute.js'
import cartRouter from './routes/cartRoute.js'
import orderRouter from './routes/orderRoute.js'
import reviewRouter from './routes/reviewRoute.js'
import categoryRouter from './routes/categoryRoute.js'
import tableRouter from './routes/tableRoute.js'
import printerRouter from './routes/printerRoute.js'
import printAgentRouter from './routes/printAgentRoute.js'
import dns from 'node:dns/promises'
dns.setServers(["8.8.8.8", "1.1.1.1"]);

// app config

const app = express()
const port = process.env.PORT || 4000

connectDB().catch((error) => console.error('DB connection error:', error))
connectCloudinary()

// middlewares

app.use(express.json())
app.use(cors())

// api endpoits
app.use('/api/user',userRouter)
app.use('/api/barman',barmanRouter)
app.use('/api/product',productRouter)
app.use('/api/cart',cartRouter)
app.use('/api/order',orderRouter)
app.use('/api/review', reviewRouter)
app.use('/api/category', categoryRouter)
app.use('/api/table', tableRouter)
app.use('/api/printer', printerRouter)
app.use('/api/print-agent', printAgentRouter)

app.get('/',(req,res)=>{
    res.send("API Working")
})

// On Vercel the app is exported as a serverless function, no need to listen
if (!process.env.VERCEL) {
    app.listen(port,()=> console.log('Server started on PORT : '+ port))
}

export default app