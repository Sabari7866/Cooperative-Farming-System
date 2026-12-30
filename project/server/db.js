const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        // Use MONGODB_URI / MONGO_URL in production, defaulting to local MongoDB in dev
        const uri =
            process.env.MONGODB_URI ||
            process.env.MONGO_URL ||
            'mongodb://127.0.0.1:27017/agrismart';

        const hasDbPath = /^mongodb(?:\+srv)?:\/\/[^/]+\/[^?]+/.test(uri);
        const options = {};
        if (!hasDbPath) {
            options.dbName = process.env.MONGODB_DB_NAME || 'agrismart';
            if (uri.includes('@') && !uri.includes('authSource=')) {
                options.authSource = 'admin';
            }
        }

        await mongoose.connect(uri, options);

        console.log(`✅ MongoDB Connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    } catch (error) {
        console.error(`❌ Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;
