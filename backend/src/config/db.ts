import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || '');
    console.log(`MongoDB Csatlakozva: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Hiba a csatlakozás során: ${error}`);
    process.exit(1);
  }
};