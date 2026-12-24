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
        if (!['IN', 'OUT'].includes(type)) {
            return res.status(400).json({ message: 'Loại điều chỉnh kho không hợp lệ!' });
        }
        for (const item of items) {
            if (!item.productId || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) <= 0) {
                return res.status(400).json({ message: 'Thông tin điều chỉnh tồn kho không hợp lệ!' });
            }
        }

        //Kiểm tra toàn bộ dữ liệu trước khi ghi lịch sử và thay đổi tồn kho
        for (const item of items) {
            if (type === 'OUT') {
                const product = await Product.findById(item.productId);
                if (!product) {
                    return res.status(404).json({ message: `Không tìm thấy sản phẩm ID: ${item.productId}` });
                }
                if (product.stock < item.quantity) {
                    return res.status(400).json({
                        message: `Sản phẩm "${product.name}" không đủ tồn kho để xuất điều chỉnh!`
                    });
                }
            }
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
            .sort({ createdAt: -1 });

        res.status(200).json(adjustments);
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
} 