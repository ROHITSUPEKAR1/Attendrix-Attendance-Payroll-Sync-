import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, execute } from '../config/database';
import { config } from '../config';

export async function register(req: Request, res: Response) {
    try {
        const { company_name, industry, email, password, name } = req.body;

        if (!company_name || !email || !password || !name) {
            return res.status(400).json({ error: 'company_name, email, password, and name are required' });
        }

        // Check if email already exists
        const existing = await queryOne('SELECT id FROM users WHERE email = ?', [email]);
        if (existing) {
            return res.status(409).json({ error: 'Email already registered' });
        }

        const companyId = uuidv4();
        const userId = uuidv4();
        const employeeId = uuidv4();
        const passwordHash = await bcrypt.hash(password, 12);

        // Create company
        await execute(
            'INSERT INTO companies (id, name, industry) VALUES (?, ?, ?)',
            [companyId, company_name, industry || null]
        );

        // Create employee record for admin
        await execute(
            'INSERT INTO employees (id, company_id, name, email, designation, department, joining_date, status) VALUES (?, ?, ?, ?, ?, ?, CURDATE(), ?)',
            [employeeId, companyId, name, email, 'Admin', 'Management', 'active']
        );

        // Create admin user
        await execute(
            'INSERT INTO users (id, company_id, email, password_hash, role, employee_id) VALUES (?, ?, ?, ?, ?, ?)',
            [userId, companyId, email, passwordHash, 'company_admin', employeeId]
        );

        const token = jwt.sign(
            { id: userId, email, role: 'company_admin', company_id: companyId, employee_id: employeeId },
            config.jwt.secret,
            { expiresIn: Number(config.jwt.expiresIn) || 86400 }
        );

        return res.status(201).json({
            message: 'Company registered successfully',
            token,
            user: { id: userId, email, role: 'company_admin', company_id: companyId, name },
        });
    } catch (error: any) {
        console.error('Registration error:', error);
        return res.status(500).json({ error: 'Registration failed' });
    }
}

export async function login(req: Request, res: Response) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const user = await queryOne<any>(
            'SELECT u.*, e.name as employee_name FROM users u LEFT JOIN employees e ON u.employee_id = e.id WHERE u.email = ?',
            [email]
        );

        if (!user || !user.is_active) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isValid = await bcrypt.compare(password, user.password_hash);
        if (!isValid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role, company_id: user.company_id, employee_id: user.employee_id },
            config.jwt.secret,
            { expiresIn: Number(config.jwt.expiresIn) || 86400 }
        );

        return res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                company_id: user.company_id,
                employee_id: user.employee_id,
                name: user.employee_name,
            },
        });
    } catch (error: any) {
        console.error('Login error:', error);
        return res.status(500).json({ error: 'Login failed' });
    }
}

export async function getMe(req: Request, res: Response) {
    try {
        const user = await queryOne<any>(
            `SELECT u.id, u.email, u.role, u.company_id, u.employee_id, e.name, c.name as company_name
       FROM users u
       LEFT JOIN employees e ON u.employee_id = e.id
       LEFT JOIN companies c ON u.company_id = c.id
       WHERE u.id = ?`,
            [req.user!.id]
        );

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        return res.json({ user });
    } catch (error) {
        console.error('Get me error:', error);
        return res.status(500).json({ error: 'Failed to get user info' });
    }
}
