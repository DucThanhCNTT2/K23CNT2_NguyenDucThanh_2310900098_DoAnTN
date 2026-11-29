import { Response, Request } from 'express';
import { StockAdjustment } from '../models/StockAdjustment.model';
import { Product } from '../models/Product.model';
import { AuthRequest } from '../middlewares/auth.middleware';

//1 Tạo phiếu điều chỉnh kho 
export const createStockAdjustment = async (req: AuthRequest, res: Response) => {
    try {
        const {items, reason, type} = req.body;
        const staffId = req.user?.id;

        if (!items || !items.length || !reason || !type) {
            return res.status(400).json({ message: 'Vui lòng cung cấp đầy đủ thông tin điều chỉnh kho!' });
        }

        //Tạo lịch sử điều chỉnh
        const adjustment = new StockAdjustment ({
            staffId,
            items,
            reason,
            type,
        });

        await adjustment.save();

        //Cập nhật tồn kho sản phẩm thực tế
        for(const item of items) {
            const quantityChange = type == 'IN' ? item.quantity : -item.quantity;
            await Product.findByIdAndUpdate(item.productId, {
                $inc: {stock: quantityChange},
            });
        }

        res.status(201).json({message: 'Điều chỉnh kho thành công!',adjustment,});
    } catch (error:any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//2 Lấy danh sách lịch sử điều chỉnh kho
export const getStockAdjustments = async (req: Request, res: Response) => {
    try{
        const adjustments = await StockAdjustment.find()
            .populate('staffId', 'name email role')
            .populate('items.productId', 'name stock')
            .sort({ createAt: -1});

        res.status(200).json(adjustments);
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
} 