import { Request ,Response } from 'express';
import { WorkShift } from '../models/WorkShift.model';
import { Order } from '../models/Order.model';
import { User } from '../models/User.model';
import { AuthRequest } from '../middlewares/auth.middleware';
//1 Mở ca làm việc
export const openShift = async (req: AuthRequest, res: Response) => {
    try{
        const staffId = req.user?.id;
        const { startCash = 0, note } = req.body;

        // Không cho mở ca mới khi ca trước vẫn chưa được chốt.
        const existingOpenShift = await WorkShift.findOne({ status: 'Open' }).sort({ startTime: 1 });
        if (existingOpenShift) {
            const previousStaff = await User.findById(existingOpenShift.staffId).select('name phone');
            const isSameStaff = String(existingOpenShift.staffId) === staffId;
            const staffName = previousStaff?.name || 'Nhân viên trước';
            const startTime = new Date(existingOpenShift.startTime).toLocaleString('vi-VN');

            return res.status(409).json({
                message: isSameStaff
                    ? `Bạn vẫn còn ca chưa chốt (mở lúc ${startTime}). Vui lòng chốt ca trước khi mở ca mới.`
                    : `${staffName} vẫn chưa chốt ca đã mở lúc ${startTime}. Vui lòng liên hệ nhân viên đó chốt ca trước khi mở ca mới.`,
                shift: existingOpenShift,
            });
        }
        
        const shift = new WorkShift({
            staffId,
            startTime: new Date(),
            startCash,
            revenue: 0,
            expectedCash: startCash,
            note,
            status: 'Open',
        });

        await shift.save();
        res.status(201).json({ message: 'Mở ca làm việc thành công!', shift });
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//2 Chốt ca làm việc và đối soát tiền mặt
export const closeShift = async (req: AuthRequest, res: Response) => {
    try{
        const { id } = req.params;
        const { actualCash, note } = req.body;

        if (actualCash === undefined || actualCash === null || actualCash < 0 ) {
            return res.status(400).json({ message: 'Vui lòng nhập số tiền mặt thực tế khi chốt ca!' });
        }

        const shift = await WorkShift.findById(id);
        if (!shift) {
            return res.status(404).json({ message: 'Không tìm thấy ca làm việc!' });
        }
        if (shift.status === 'Closed') {
            return res.status(400).json({ message: 'Ca làm việc này đã được chốt trước đó!' });
        }
        if (req.user?.role === 'staff' && String(shift.staffId) !== req.user.id) {
            return res.status(403).json({ message: 'Bạn không thể chốt ca làm việc của nhân viên khác!' });
        }

        const endTime = new Date();

        //Tính tổng doanh thu các đơn đã thanh toán trong khoảng thời gian của ca
        const paidOrders = await Order.find({
            paymentStatus: 'Paid',
            createdAt: { $gte: shift.startTime, $lte: endTime },
        });

        const revenue = paidOrders.reduce((sum, order) => sum + (order.finalPrice || 0), 0);

        //Tiền mặt dự kiến = tiền đầu ca + tiền mặt từ đơn thanh toán Cash trong ca
        const cashOrdersTotal = paidOrders
            .filter((order) => order.paymentMethod === 'Cash')
            .reduce((sum, order) => sum + (order.finalPrice || 0), 0);

        const expectedCash = shift.startCash + cashOrdersTotal;
        // Tiền chốt ca = Doanh thu ca - Tiền mặt thực tế
        const difference = revenue - actualCash;

        shift.endTime = endTime;
        shift.revenue = revenue;
        shift.expectedCash = expectedCash;
        shift.actualCash = actualCash;
        shift.difference = difference;
        shift.status = 'Closed';
        if (note !== undefined) {
            shift.note = note;
        }

        await shift.save();

        res.status(200).json({ message: 'Chốt ca làm việc thành công!', shift, difference});
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//3 Xem ca làm việc đang mở của nhân viên hiện tại
export const getCurrentShift = async (req: AuthRequest, res: Response) => {
    try{
        const staffId = req.user?.id;
        const shift = await WorkShift.findOne({ staffId: staffId as any, status:'Open' })
            .populate('staffId', 'name phone email role');
        res.status(200).json({ shift });
    }catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message });
    }
};

//4 Lấy danh sách lịch sử các ca làm việc
export const getShifts = async (req: AuthRequest, res: Response) => {
    try{
        const query: any = {};
        //Nếu là staff chỉ xem của mình, admin xem toàn bộ
        if (req.user?.role === 'staff') {
            query.staffId = req.user.id;
        }

        const shifts = await WorkShift.find(query)
            .populate('staffId', 'name phone email role')
            .sort({ createdAt: -1 });

        res.status(200).json(shifts);
    } catch (error: any) {
        res.status(500).json({ message: 'Lỗi server', error: error.message })
    }
};