import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db';

import categoryRoutes from './routes/category.routes';
import productRoutes from './routes/product.routes';
import authRoutes from './routes/auth.routes';
import purchaseOrderRoutes from './routes/purchaseOrder.routes';
import stockAdjustmentRoutes from './routes/stockAdjustment.routes';
import orderRoutes from './routes/order.routes';
import voucherRoutes from './routes/voucher.routes';
import workShiftRoutes from './routes/workShift.routes';
import supplierRoutes from './routes/supplier.routes';
import userRoutes from './routes/user.routes';

dotenv.config();
connectDB();

const app = express();

app.use(cors());
app.use(express.json({ limit: '20mb' }));

app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
app.use('/api/stock-adjustments', stockAdjustmentRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/vouchers', voucherRoutes);
app.use('/api/work-shifts', workShiftRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/users', userRoutes);

const PORT = process.env.PORT || 5000;

app.get('/', (req, res) => {
  res.send('API QT Customer is running...');
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});