import { Request, Response } from 'express';
import { Order } from '../models/Order.model';
import { Product } from '../models/Product.model';
import { Voucher } from '../models/Voucher.model';
import { User } from '../models/User.model';
import { AuthRequest } from '../middlewares/auth.middleware';

const findCustomerByIdentifier = async (identifier?: unknown, legacyCustomerId?: unknown) => {
    const normalizedIdentifier = typeof identifier === 'string' ? identifier.trim() : '';

    if (normalizedIdentifier) {
        const customer = await User.findOne({
            $or: [
                { phone: normalizedIdentifier },
                { email: normalizedIdentifier.toLowerCase() },
            ],
        });
        if (customer) return customer;
    }

    if (typeof legacyCustomerId === 'string' && /^[0-9a-fA-F]{24}$/.test(legacyCustomerId)) {
        return User.findById(legacyCustomerId);
    }

    return null;
};

//1 Tạo hóa đơn bán hàng POS / đơn hàng mới
export const createOrder = async (req: AuthRequest, res: Response) => {
    try {
        const{
            customerId,
            customerIdentifier,
            orderItems,
            shippingAddress,
            voucherCode,
            paymentMethod,
            isPOS,
            customerName,
            phone,
        } = req.body;

        if (!orderItems || orderItems.length === 0) {
            return res.status(400).json({ message: 'Danh sách sản phẩm trong đơn hàng không được trống!' });
        }

        if (isPOS && !['admin', 'staff'].includes(req.user?.role || '')) {
            return res.status(403).json({ message: 'Chỉ nhân viên hoặc quản trị viên mới được tạo hóa đơn POS!' });
        }

        const hasPosCustomerIdentifier = Boolean(
            isPOS &&
            (
                (typeof customerIdentifier === 'string' && customerIdentifier.trim()) ||
                (typeof customerId === 'string' && customerId.trim())
            )
        );

        const posCustomer = hasPosCustomerIdentifier
            ? await findCustomerByIdentifier(customerIdentifier, customerId)
            : null;

        if (hasPosCustomerIdentifier && !posCustomer) {
            return res.status(404).json({
                message: 'Không tìm thấy hội viên bằng số điện thoại hoặc email này!',
            });
        }

        if (posCustomer && posCustomer.role !== 'member') {
            return res.status(400).json({
                message: 'Tài khoản này không phải tài khoản hội viên!',
            });
        }

        const quantityByProduct = new Map<string, number>();
        for (const item of orderItems) {
            if (!item.productId || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) <= 0) {
                return res.status(400).json({ message: 'Sản phẩm hoặc số lượng trong đơn hàng không hợp lệ!' });
            }
            const productId = String(item.productId);
            quantityByProduct.set(productId, (quantityByProduct.get(productId) || 0) + Number(item.quantity));
        }

        let totalPrice = 0;
        const processedItems = [];

        //Bước A: Kiểm tra tồn kho và tính tổng tiền gốc
        for (const [productId, quantity] of quantityByProduct.entries()) {
            const product = await Product.findById(productId);
            if (!product) {
                return res.status(404).json({ message: `Không tìm thấy sản phẩm ID: ${productId}` });
            }
            if (product.stock < quantity) {
                return res.status(400).json({
                    message: `Sản phẩm "${product.name}" không đủ số lượng tồn kho (Còn lại: ${product.stock})!`,
                });
            }

            totalPrice += product.price * quantity;
            processedItems.push({
                productId: product._id,
                quantity,
                price: product.price,
            });
        }

        //Bước B: Kiểm tra và áp dụng voucher(nếu có)
        let discountAmount = 0;
        let appliedVoucherId = undefined;

        if(voucherCode) {
            const voucher = await Voucher.findOne({ code: voucherCode.toUpperCase(), isActive: true});
            const now = new Date();

            if (!voucher) {
                return res.status(404).json({ message: 'Mã giảm giá không tồn tại hoặc đã bị vô hiệu hóa!' });
            }
            if (now < voucher.startDate || now > voucher.endDate) {
                return res.status(400).json({ message: 'Mã giảm giá chưa đến thời gian áp dụng hoặc đã hết hạn!' });
            }
            if (voucher.usedCount >= voucher.usageLimit) {
                return res.status(400).json({ message: 'Mã giảm giá đã hết lượt sử dụng!' });
            }
            if (totalPrice < voucher.minOrderValue) {
                return res.status(400).json({
                    message: `Đơn hàng tối thiểu phải đạt ${voucher.minOrderValue.toLocaleString()}đ để áp dụng mã này!`,
                });
            }

            //Kiểm tra điều kiện đối tượng hội viên
            if (voucher.targetRole === 'member') {
                const customer = isPOS
                    ? posCustomer
                    : req.user?.id
                        ? await User.findById(req.user.id)
                        : null;
                if (!customer || customer.role !== 'member') {
                    return res.status(403).json({ message: 'Mã giảm giá này chỉ dành riêng cho Hội viên thân thiết!' });
                }
            }

            //Tính số tiền được giảm
            if (voucher.discountType === 'fixed') {
                discountAmount = voucher.discountValue;
            } else if (voucher.discountType === 'percentage') {
                discountAmount = (totalPrice * voucher.discountValue) / 100;
                if (voucher.maxDiscountAmount && discountAmount > voucher.maxDiscountAmount) {
                    discountAmount = voucher.maxDiscountAmount;
                }
            }

            appliedVoucherId = voucher._id;

            //Tăng số lượng đã sử dụng của voucher
            await Voucher.findByIdAndUpdate(voucher._id, {$inc: { usedCount: 1 } });
        }
        const finalPrice = Math.max(0, totalPrice - discountAmount);

        //Bước C: Tạo đơn
        //Nếu bán tại quầy: mặc định status là đã thanh toán và hoàn thành
        const orderCustomerId = isPOS ? posCustomer?._id : req.user?.id;
        if (!isPOS && !orderCustomerId) {
            return res.status(400).json({ message: 'Không xác định được khách hàng của đơn hàng!' });
        }

        const normalizedShippingAddress = isPOS
            ? undefined
            : typeof shippingAddress === 'string'
                ? {
                    fullName: customerName ? String(customerName).trim() : undefined,
                    phone: phone ? String(phone).trim() : undefined,
                    address: String(shippingAddress).trim(),
                }
                : shippingAddress;

        const newOrder = new Order({
            userId: orderCustomerId,
            orderItems: processedItems,
            shippingAddress: normalizedShippingAddress,
            totalPrice,
            discountAmount,
            finalPrice,
            voucherId: appliedVoucherId,
            paymentMethod: paymentMethod || (isPOS ? 'Cash' : 'COD' ),
            paymentStatus: isPOS ? 'Paid' : 'Pending',
            orderStatus: isPOS ? 'Delivered' : 'Pending',
        });

        await newOrder.save();

        //Bước D: Trừ số lượng tồn kho
        for (const item of processedItems) {
            await Product.findByIdAndUpdate(item.productId, {
                $inc: { stock: -item.quantity},
            });
        }

        //Bước E: Cộng điểm tích lũy cho hội viên (10.000đ = 1 điểm)
        if (orderCustomerId) {
            const customer = await User.findById(orderCustomerId);
            if (customer && customer.role === 'member') {
                const earnedPoints = Math.floor(finalPrice / 10000);
                if (earnedPoints > 0) {
                    await User.findByIdAndUpdate(orderCustomerId, {
                        $inc: {loyaltyPoints: earnedPoints},
                    });
                }
            }
        }

        res.status(201).json({ message: isPOS?'Thanh toán hóa đơn POS thành công!' : 'Đặt hàng thành công!', order: newOrder});
    } catch (error: any) {
        res.status(500).json({ message: 'Lỗi sever', error: error.message});
    }
};

//2 Lấy danh sách toàn bộ đơn hàng / hóa đơn (cho Admin / Staff)
export const getAllOrders = async (req: Request, res: Response) => {
    try{
        const orders = await Order.find()
        .populate ('userId', 'name phone email role')
        .populate ('voucherId', 'code discountValue discountType')
        .sort({ createdAt: -1 });

        res.status(200).json(orders);
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//3 Lấy lịch sử đơn hàng của cá nhân người dùng đang đăng nhập
export const getMyOrders = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Vui lòng đăng nhập để xem đơn hàng!' });
    }

    const orders = await Order.find({ userId: userId as any })
      .populate('orderItems.productId', 'name images price')
      .sort({ createdAt: -1 });

        res.status(200).json(orders);
    } catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message })
    }
};

//4 Cập nhật trạng thái đơn hàng và thanh toán
export const updateOrderStatus = async (req: Request, res: Response) => {
    try{
        const{id} = req.params;
        const{orderStatus, paymentStatus} = req.body;
        const validOrderStatuses = ['Pending', 'Processing', 'Shipping', 'Delivered', 'Cancelled'];
        const validPaymentStatuses = ['Pending', 'Paid'];
        if (orderStatus && !validOrderStatuses.includes(orderStatus)) {
            return res.status(400).json({ message: 'Trạng thái đơn hàng không hợp lệ!' });
        }
        if (paymentStatus && !validPaymentStatuses.includes(paymentStatus)) {
            return res.status(400).json({ message: 'Trạng thái thanh toán không hợp lệ!' });
        }

        const order = await Order.findById(id);
        if (!order) {
            return res.status(404).json({ message: 'Không tìm thấy đơn hàng!' });
        }

        //Nếu đơn hàng bị hủy, hoàn lại tồn kho
        if(orderStatus === 'Cancelled' && order.orderStatus !== 'Cancelled') {
            for (const item of order.orderItems) {
                await Product.findByIdAndUpdate(item.productId, {
                    $inc: { stock: item.quantity},
                });
            }
        }

        if(orderStatus) order.orderStatus = orderStatus;
        if(paymentStatus) order.paymentStatus = paymentStatus;

        await order.save();
        res.status(200).json({ message: 'Cập nhật trạng thái đơn hàng thành công!', order });
    }catch (error: any){
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};