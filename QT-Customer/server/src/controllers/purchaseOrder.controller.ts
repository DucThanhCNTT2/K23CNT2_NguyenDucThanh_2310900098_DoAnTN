import {Request, Response} from 'express';
import {PurchaseOrder} from '../models/PurchaseOrder.model';
import {Product} from '../models/Product.model';
import {AuthRequest} from '../middlewares/auth.middleware';

//1 Tạo phiếu nhập kho mới từ nhà cung cấp
export const createPurchaseOrder = async (req: AuthRequest, res: Response) => {
    try {
        let {supplierId, items, note} = req.body;
        const staffId = req.user?.id;

        if (!items || !items.length) {
            return res.status(400).json({ message: 'Vui lòng cung cấp nhà cung cấp và danh sách sản phẩm nhập!'});
        }
        for (const item of items) {
            if (!item.productId || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) <= 0
                || !Number.isFinite(Number(item.importPrice)) || Number(item.importPrice) < 0) {
                return res.status(400).json({ message: 'Thông tin sản phẩm nhập kho không hợp lệ!' });
            }
        }

        let totalAmount = 0;

        //Kiểm tra và tình tổng tiền, đồng thời chuẩn bị cập nhật tồn kho
        for(const item of items) {
            const product = await Product.findById(item.productId);
            if (!product) {
                return res.status(404).json({ message: `Không tìm thấy sản phẩm với ID: ${item.productId}` });
            }

            let detectedSupplierId = product.supplierId?.toString();
            if (!detectedSupplierId) {
                const previousOrder: any = await (PurchaseOrder.findOne as any)({
                    'items.productId': product._id,
                }).sort({ createdAt: -1 });
                detectedSupplierId = previousOrder?.supplierId?.toString();
            }

            if (detectedSupplierId) {
                if (supplierId && String(supplierId) !== detectedSupplierId) {
                    return res.status(400).json({
                        message: `Sản phẩm ${product.name} thuộc nhà cung cấp đã được thiết lập trước đó. Không thể nhập từ nhà cung cấp khác!`,
                    });
                }
                supplierId = detectedSupplierId;
                await Product.findByIdAndUpdate(product._id, { supplierId: detectedSupplierId });
            } else if (supplierId) {
                await Product.findByIdAndUpdate(product._id, { supplierId });
            }
            totalAmount += item.quantity * item.importPrice;
        }

        if (!supplierId) {
            return res.status(400).json({ message: 'Vui lòng chọn nhà cung cấp cho sản phẩm nhập kho!' });
        }

        //Tạo phiếu nhập kho
        const purchaseOrder = new PurchaseOrder({
            supplierId,
            staffId,
            items,
            totalAmount,
            note,
        });

        await purchaseOrder.save();

        //Tự động cộng dồn số lượng tồn kho cho các sản phẩm trong phiếu nhập
        for (const item of items) {
            await Product.findByIdAndUpdate(item.productId, {
                $inc: {stock: item.quantity},
            });
        }

        res.status(201).json({
            message: 'Lập phiếu nhập kho thành công và đã cập nhật tồn kho!',
            purchaseOrder,
        });
    } catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//2 Lấy danh sách tất cả phiếu nhập kho
export const getPurchaseOrders = async (req: Request, res: Response) => {
    try {
        const purchaseOrders = await PurchaseOrder.find()
            .populate('supplierId', 'name phone address')
            .populate('staffId', 'name email role')
            .sort({ createdAt: -1 });

        res.status(200).json(purchaseOrders);
    } catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//3 Lấy chi tiết một phiếu nhập kho theo ID
export const getPurchaseOrderById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const purchaseOrder = await PurchaseOrder.findById(id)
            .populate('supplierId', 'name phone address contactName')
            .populate('staffId', 'name email')
            .populate('items.productId', 'name price images');

        if(!purchaseOrder) {
            return res.status(404).json({ message: 'Không tìm thấy phiếu nhập kho!' });
        }

        res.status(200).json(purchaseOrder);
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};