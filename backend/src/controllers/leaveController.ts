import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, execute } from '../config/database';

export async function getLeaves(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const { employee_id, status, leave_type } = req.query;

        let sql = `SELECT l.*, e.name as employee_name, e.department
               FROM leaves l
               JOIN employees e ON l.employee_id = e.id
               WHERE l.company_id = ?`;
        const params: any[] = [companyId];

        if (req.user!.role === 'employee') {
            sql += ' AND l.employee_id = ?';
            params.push(req.user!.employee_id);
        } else if (employee_id) {
            sql += ' AND l.employee_id = ?';
            params.push(employee_id);
        }

        if (status) {
            sql += ' AND l.status = ?';
            params.push(status);
        }
        if (leave_type) {
            sql += ' AND l.leave_type = ?';
            params.push(leave_type);
        }

        sql += ' ORDER BY l.created_at DESC';

        const leaves = await query(sql, params);
        return res.json({ leaves });
    } catch (error) {
        console.error('Get leaves error:', error);
        return res.status(500).json({ error: 'Failed to get leaves' });
    }
}

export async function applyLeave(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const employeeId = req.user!.employee_id;

        if (!employeeId) {
            return res.status(400).json({ error: 'No employee profile linked' });
        }

        const { leave_type, start_date, end_date, reason } = req.body;

        if (!leave_type || !start_date || !end_date) {
            return res.status(400).json({ error: 'leave_type, start_date, and end_date are required' });
        }

        const id = uuidv4();
        await execute(
            `INSERT INTO leaves (id, employee_id, company_id, leave_type, start_date, end_date, reason, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
            [id, employeeId, companyId, leave_type, start_date, end_date, reason || null]
        );

        const leave = await queryOne('SELECT * FROM leaves WHERE id = ?', [id]);
        return res.status(201).json({ message: 'Leave applied successfully', leave });
    } catch (error) {
        console.error('Apply leave error:', error);
        return res.status(500).json({ error: 'Failed to apply leave' });
    }
}

export async function updateLeave(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const companyId = req.user!.company_id;
        const { status } = req.body;

        if (!status || !['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Status must be approved or rejected' });
        }

        const existing = await queryOne<any>(
            'SELECT * FROM leaves WHERE id = ? AND company_id = ?',
            [id, companyId]
        );

        if (!existing) {
            return res.status(404).json({ error: 'Leave request not found' });
        }

        await execute(
            'UPDATE leaves SET status = ?, approved_by = ? WHERE id = ?',
            [status, req.user!.id, id]
        );

        // If approved, mark attendance as on_leave for those dates
        if (status === 'approved') {
            const start = new Date(existing.start_date);
            const end = new Date(existing.end_date);
            for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                const dateStr = d.toISOString().split('T')[0];
                const attId = uuidv4();
                try {
                    await execute(
                        `INSERT INTO attendance (id, employee_id, company_id, date, status)
             VALUES (?, ?, ?, ?, 'on_leave')
             ON DUPLICATE KEY UPDATE status = 'on_leave'`,
                        [attId, existing.employee_id, companyId, dateStr]
                    );
                } catch (e) {
                    // Ignore duplicate errors
                }
            }
        }

        const leave = await queryOne('SELECT * FROM leaves WHERE id = ?', [id]);
        return res.json({ message: `Leave ${status}`, leave });
    } catch (error) {
        console.error('Update leave error:', error);
        return res.status(500).json({ error: 'Failed to update leave' });
    }
}
