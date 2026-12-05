import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import connectDB from './configs/db.js';
import authRouter from './routes/authRoutes.js';
import showRouter from './routes/showRoutes.js';
import bookingRouter from './routes/bookingRoutes.js';
import adminRouter from './routes/adminRoutes.js';
import userRouter from './routes/userRoutes.js';
import { seedAdminUser } from './controllers/authController.js';
import { cleanupExpiredBookings } from './utils/bookingCleanup.js';

const app = express()
const port = process.env.PORT || 3000

await connectDB()
await seedAdminUser()
await cleanupExpiredBookings()

// Periodically release seats for any unpaid bookings past their 10-minute hold
setInterval(() => {
    cleanupExpiredBookings().catch((err) =>
        console.error('Expired booking cleanup error:', err.message)
    );
}, 30 * 1000);

// middleware
app.use(express.json())
app.use(cors())

// API routes
app.get('/', (req, res) => res.send('server is live!!!!'))
app.use('/api/auth', authRouter)
app.use('/api/show', showRouter)
app.use('/api/booking', bookingRouter)
app.use('/api/admin', adminRouter)
app.use('/api/user', userRouter)

app.listen(port, () => console.log(`server listening at http://localhost:${port}`))
