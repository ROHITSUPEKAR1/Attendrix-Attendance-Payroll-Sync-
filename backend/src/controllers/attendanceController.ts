import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, execute } from '../config/database';

export async function checkIn(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const employeeId = req.user!.employee_id;

        if (!employeeId) {
            return res.status(400).json({ error: 'No employee profile linked' });
        }

        const today = new Date().toISOString().split('T')[0];

        // Check if already clocked in today
        const existing = await queryOne<any>(
            'SELECT * FROM attendance WHERE employee_id = ? AND date = ?',
            [employeeId, today]
        );

        if (existing && existing.clock_in_time) {
            return res.status(400).json({ error: 'Already clocked in today' });
        }

        const now = new Date();
        const id = uuidv4();

        // Get company settings to determine late status
        const company = await queryOne<any>('SELECT * FROM companies WHERE id = ?', [companyId]);
        const workStart = 9; // Default 9 AM
        const currentHour = now.getHours();
        const status = currentHour > workStart ? 'late' : 'present';

        await execute(
            `INSERT INTO attendance (id, employee_id, company_id, date, clock_in_time, status)
       VALUES (?, ?, ?, ?, NOW(), ?)`,
            [id, employeeId, companyId, today, status]
        );

        const record = await queryOne('SELECT * FROM attendance WHERE id = ?', [id]);
        return res.status(201).json({ message: 'Clocked in successfully', attendance: record });
    } catch (error: any) {
        console.error('Check in error:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Already have an attendance record for today' });
        }
        return res.status(500).json({ error: 'Clock in failed' });
    }
}

export async function checkOut(req: Request, res: Response) {
    try {
        const employeeId = req.user!.employee_id;
        if (!employeeId) {
            return res.status(400).json({ error: 'No employee profile linked' });
        }

        const today = new Date().toISOString().split('T')[0];

        const existing = await queryOne<any>(
            'SELECT * FROM attendance WHERE employee_id = ? AND date = ?',
            [employeeId, today]
        );

        if (!existing) {
            return res.status(400).json({ error: 'No clock-in record found for today' });
        }

        if (existing.clock_out_time) {
            return res.status(400).json({ error: 'Already clocked out today' });
        }

        // Calculate total hours
        const clockIn = new Date(existing.clock_in_time);
        const clockOut = new Date();
        const diffMs = clockOut.getTime() - clockIn.getTime();
        const totalHours = Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100;

        // Get company working hours to calculate overtime
        const company = await queryOne<any>('SELECT * FROM companies WHERE id = ?', [req.user!.company_id]);
        const workingHours = company ? parseFloat(company.working_hours_per_day) : 8;
        const overtimeHours = Math.max(0, Math.round((totalHours - workingHours) * 100) / 100);

        // Determine status
        let status = existing.status;
        if (totalHours < workingHours / 2) {
            status = 'half_day';
        }

        await execute(
            `UPDATE attendance SET clock_out_time = NOW(), total_hours = ?, overtime_hours = ?, status = ?
       WHERE id = ?`,
            [totalHours, overtimeHours, status, existing.id]
        );

        const record = await queryOne('SELECT * FROM attendance WHERE id = ?', [existing.id]);
        return res.json({ message: 'Clocked out successfully', attendance: record });
    } catch (error) {
        console.error('Check out error:', error);
        return res.status(500).json({ error: 'Clock out failed' });
    }
}

export async function getAttendance(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const { employee_id, start_date, end_date, status } = req.query;

        let sql = `SELECT a.*, e.name as employee_name, e.department
               FROM attendance a
               JOIN employees e ON a.employee_id = e.id
               WHERE a.company_id = ?`;
        const params: any[] = [companyId];

        // If employee role, only show own attendance
        if (req.user!.role === 'employee') {
            sql += ' AND a.employee_id = ?';
            params.push(req.user!.employee_id);
        } else if (employee_id) {
            sql += ' AND a.employee_id = ?';
            params.push(employee_id);
        }

        if (start_date) {
            sql += ' AND a.date >= ?';
            params.push(start_date);
        }
        if (end_date) {
            sql += ' AND a.date <= ?';
            params.push(end_date);
        }
        if (status) {
            sql += ' AND a.status = ?';
            params.push(status);
        }

        sql += ' ORDER BY a.date DESC, e.name ASC';

        const attendance = await query(sql, params);
        return res.json({ attendance });
    } catch (error) {
        console.error('Get attendance error:', error);
        return res.status(500).json({ error: 'Failed to get attendance' });
    }
}

export async function updateAttendance(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const companyId = req.user!.company_id;
        const { clock_in_time, clock_out_time, status, notes } = req.body;

        const existing = await queryOne('SELECT id FROM attendance WHERE id = ? AND company_id = ?', [id, companyId]);
        if (!existing) {
            return res.status(404).json({ error: 'Attendance record not found' });
        }

        // Recalculate hours if times changed
        let totalHours = undefined;
        let overtimeHours = undefined;
        if (clock_in_time && clock_out_time) {
            const ci = new Date(clock_in_time);
            const co = new Date(clock_out_time);
            totalHours = Math.round(((co.getTime() - ci.getTime()) / (1000 * 60 * 60)) * 100) / 100;
            const company = await queryOne<any>('SELECT working_hours_per_day FROM companies WHERE id = ?', [companyId]);
            const wh = company ? parseFloat(company.working_hours_per_day) : 8;
            overtimeHours = Math.max(0, Math.round((totalHours - wh) * 100) / 100);
        }

        await execute(
            `UPDATE attendance SET
       clock_in_time = COALESCE(?, clock_in_time),
       clock_out_time = COALESCE(?, clock_out_time),
       total_hours = COALESCE(?, total_hours),
       overtime_hours = COALESCE(?, overtime_hours),
       status = COALESCE(?, status),
       notes = COALESCE(?, notes)
       WHERE id = ? AND company_id = ?`,
            [clock_in_time, clock_out_time, totalHours, overtimeHours, status, notes, id, companyId]
        );

        const record = await queryOne('SELECT * FROM attendance WHERE id = ?', [id]);
        return res.json({ message: 'Attendance updated', attendance: record });
    } catch (error) {
        console.error('Update attendance error:', error);
        return res.status(500).json({ error: 'Failed to update attendance' });
    }
}

export async function getTodayAttendance(req: Request, res: Response) {
    try {
        const employeeId = req.user!.employee_id;
        const today = new Date().toISOString().split('T')[0];

        const record = await queryOne(
            'SELECT * FROM attendance WHERE employee_id = ? AND date = ?',
            [employeeId, today]
        );

        return res.json({ attendance: record });
    } catch (error) {
        console.error('Get today attendance error:', error);
        return res.status(500).json({ error: 'Failed to get today attendance' });
    }
}
