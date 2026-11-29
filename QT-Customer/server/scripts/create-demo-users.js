require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const accounts = [
  {
    name: 'Quản trị viên',
    phone: '0900000001',
    email: 'admin@qt.local',
    role: 'admin',
    address: 'Quản trị hệ thống',
  },
  {
    name: 'Nhân viên',
    phone: '0367907165',
    role: 'staff',
    address: 'Nhân viên cửa hàng',
  },
  {
    name: 'Khách hàng',
    phone: '0973808766',
    role: 'member',
    address: 'Khách hàng',
  },
];

const main = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const users = mongoose.connection.collection('users');
  const passwordHash = await bcrypt.hash('123456', 10);
  const now = new Date();

  for (const account of accounts) {
    await users.updateOne(
      { phone: account.phone },
      {
        $set: {
          ...account,
          password: passwordHash,
          loyaltyPoints: 0,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true }
    );
  }

  for (const account of accounts) {
    const row = await users.findOne({ phone: account.phone });
    console.log(
      JSON.stringify({
        name: account.name,
        phone: account.phone,
        email: account.email || null,
        role: account.role,
        passwordMatches: row ? await bcrypt.compare('123456', row.password) : false,
      })
    );
  }

  await mongoose.disconnect();
};

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
