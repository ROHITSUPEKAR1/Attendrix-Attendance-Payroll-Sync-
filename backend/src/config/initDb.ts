import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import { config } from './index';

async function initDatabase() {
    console.log('🗄️  Initializing database...');

    // First connect without database to create it
    const connection = await mysql.createConnection({
        host: config.db.host,
        port: config.db.port,
        user: config.db.user,
        password: config.db.password,
        multipleStatements: true,
    });

    try {
        const schemaPath = path.join(__dirname, '../../database/schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf-8');
        await connection.query(schema);
        console.log('✅ Database initialized successfully!');
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        throw error;
    } finally {
        await connection.end();
    }
}

initDatabase().catch(() => process.exit(1));
