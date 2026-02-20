import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, execute } from '../config/database';

export async function getEmployees(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const { status, department, search } = req.query;

        let sql = 'SELECT * FROM employees WHERE company_id = ?';
        const params: any[] = [companyId];

        if (status) {
            sql += ' AND status = ?';
            params.push(status);
        }
        if (department) {
            sql += ' AND department = ?';
            params.push(department);
        }
        if (search) {
            sql += ' AND (name LIKE ? OR email LIKE ? OR designation LIKE ?)';
            const s = `%${search}%`;
            params.push(s, s, s);
        }

        sql += ' ORDER BY name ASC';

        const employees = await query(sql, params);
        return res.json({ employees });
    } catch (error) {
        console.error('Get employees error:', error);
        return res.status(500).json({ error: 'Failed to get employees' });
    }
}

export async function getEmployee(req: Request, res: Response) {
    try {
        const employee = await queryOne(
            'SELECT * FROM employees WHERE id = ? AND company_id = ?',
            [req.params.id, req.user!.company_id]
        );
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }
        return res.json({ employee });
    } catch (error) {
        console.error('Get employee error:', error);
        return res.status(500).json({ error: 'Failed to get employee' });
    }
}

export async function createEmployee(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const {
            name, email, phone, designation, department,
            joining_date, salary_per_month, salary_per_day, salary_per_hour,
            manager_id, create_login, password
        } = req.body;

        if (!name || !email) {
            return res.status(400).json({ error: 'Name and email are required' });
        }

        const employeeId = uuidv4();

        await execute(
            `INSERT INTO employees (id, company_id, name, email, phone, designation, department, joining_date,
       salary_per_month, salary_per_day, salary_per_hour, manager_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
            [
                employeeId, companyId, name, email, phone || null,
                designation || null, department || null, joining_date || null,
                salary_per_month || 0, salary_per_day || 0, salary_per_hour || 0,
                manager_id || null
            ]
        );

        // Optionally create a user login for the employee
        if (create_login && password) {
            const userId = uuidv4();
            const passwordHash = await bcrypt.hash(password, 12);
            await execute(
                'INSERT INTO users (id, company_id, email, password_hash, role, employee_id) VALUES (?, ?, ?, ?, ?, ?)',
                [userId, companyId, email, passwordHash, 'employee', employeeId]
            );
            await execute('UPDATE employees SET user_id = ? WHERE id = ?', [userId, employeeId]);
        }

        const employee = await queryOne('SELECT * FROM employees WHERE id = ?', [employeeId]);
        return res.status(201).json({ message: 'Employee created successfully', employee });
    } catch (error: any) {
        console.error('Create employee error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Employee with this email already exists' });
        }
        return res.status(500).json({ error: 'Failed to create employee' });
    }
}

export async function updateEmployee(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const companyId = req.user!.company_id;
        const {
            name, email, phone, designation, department,
            joining_date, salary_per_month, salary_per_day, salary_per_hour,
            manager_id, status
        } = req.body;

        const existing = await queryOne('SELECT id FROM employees WHERE id = ? AND company_id = ?', [id, companyId]);
        if (!existing) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        await execute(
            `UPDATE employees SET
       name = COALESCE(?, name), email = COALESCE(?, email), phone = COALESCE(?, phone),
       designation = COALESCE(?, designation), department = COALESCE(?, department),
       joining_date = COALESCE(?, joining_date), salary_per_month = COALESCE(?, salary_per_month),
       salary_per_day = COALESCE(?, salary_per_day), salary_per_hour = COALESCE(?, salary_per_hour),
       manager_id = COALESCE(?, manager_id), status = COALESCE(?, status)
       WHERE id = ? AND company_id = ?`,
            [name, email, phone, designation, department, joining_date,
                salary_per_month, salary_per_day, salary_per_hour, manager_id, status, id, companyId]
        );

        const employee = await queryOne('SELECT * FROM employees WHERE id = ?', [id]);
        return res.json({ message: 'Employee updated successfully', employee });
    } catch (error) {
        console.error('Update employee error:', error);
        return res.status(500).json({ error: 'Failed to update employee' });
    }
}

export async function deleteEmployee(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const companyId = req.user!.company_id;

        await execute(
            "UPDATE employees SET status = 'inactive' WHERE id = ? AND company_id = ?",
            [id, companyId]
        );

        return res.json({ message: 'Employee deactivated successfully' });
    } catch (error) {
        console.error('Delete employee error:', error);
        return res.status(500).json({ error: 'Failed to deactivate employee' });
    }
}
