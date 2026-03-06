import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) throw new Error("MongoDB URI is missing");

declare global {
    var mongooseCache: {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
    }
}

let cached = global.mongooseCache || (global.mongooseCache = { conn: null, promise: null });

export const connectToDatabase = async () => {
    if (cached.conn) return cached.conn;

    if (!cached.promise) {
        cached.promise = mongoose.connect(MONGODB_URI, {
            bufferCommands: false,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
            family: 4, // Force IPv4 to avoid potential IPv6/TLS issues
        });
    }

    try {
        cached.conn = await cached.promise;
    }catch (e){
        cached.promise = null;
        console.error('MongoDB connection failed:', e);
        throw e;
    }
    console.info("MongoDB connection started");
    return cached.conn ;

}