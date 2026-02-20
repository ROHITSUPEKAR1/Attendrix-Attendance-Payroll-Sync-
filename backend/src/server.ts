import app from './app';
import { config } from './config';
import { getPool } from './config/database';

async function start() {
    try {
        // Test database connection
        const pool = getPool();
        const connection = await pool.getConnection();
        console.log('✅ Database connected successfully');
        connection.release();

        // Start server
        app.listen(config.port, () => {
            console.log(`🚀 Easy Attendance API running on http://localhost:${config.port}`);
            console.log(`📋 Health check: http://localhost:${config.port}/api/health`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

start();
