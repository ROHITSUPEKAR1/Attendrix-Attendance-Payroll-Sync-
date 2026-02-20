import { Request, Response } from 'express';
import { query } from '../config/database';

export async function getAttendanceReport(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const { start_date, end_date, department, employee_id } = req.query;

        let sql = `SELECT a.*, e.name as employee_name, e.department, e.designation
               FROM attendance a
               JOIN employees e ON a.employee_id = e.id
               WHERE a.company_id = ?`;
        const params: any[] = [companyId];

        if (start_date) { sql += ' AND a.date >= ?'; params.push(start_date); }
        if (end_date) { sql += ' AND a.date <= ?'; params.push(end_date); }
        if (department) { sql += ' AND e.department = ?'; params.push(department); }
        if (employee_id) { sql += ' AND a.employee_id = ?'; params.push(employee_id); }

        sql += ' ORDER BY a.date DESC, e.name ASC';

        const records = await query(sql, params);

        // Calculate summary
        const summary = {
            total_records: records.length,
            present: records.filter((r: any) => r.status === 'present').length,
            late: records.filter((r: any) => r.status === 'late').length,
            absent: records.filter((r: any) => r.status === 'absent').length,
            on_leave: records.filter((r: any) => r.status === 'on_leave').length,
            half_day: records.filter((r: any) => r.status === 'half_day').length,
            total_overtime: records.reduce((sum: number, r: any) => sum + (parseFloat(r.overtime_hours) || 0), 0),
        };

        return res.json({ report: records, summary });
    } catch (error) {
        console.error('Attendance report error:', error);
        return res.status(500).json({ error: 'Failed to generate attendance report' });
    }
}

export async function getLeaveReport(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const { start_date, end_date, department, leave_type, status } = req.query;

        let sql = `SELECT l.*, e.name as employee_name, e.department
               FROM leaves l
               JOIN employees e ON l.employee_id = e.id
               WHERE l.company_id = ?`;
        const params: any[] = [companyId];

        if (start_date) { sql += ' AND l.start_date >= ?'; params.push(start_date); }
        if (end_date) { sql += ' AND l.end_date <= ?'; params.push(end_date); }
        if (department) { sql += ' AND e.department = ?'; params.push(department); }
        if (leave_type) { sql += ' AND l.leave_type = ?'; params.push(leave_type); }
        if (status) { sql += ' AND l.status = ?'; params.push(status); }

        sql += ' ORDER BY l.created_at DESC';

        const records = await query(sql, params);

        const summary = {
            total: records.length,
            approved: records.filter((r: any) => r.status === 'approved').length,
            pending: records.filter((r: any) => r.status === 'pending').length,
            rejected: records.filter((r: any) => r.status === 'rejected').length,
        };

        return res.json({ report: records, summary });
    } catch (error) {
        console.error('Leave report error:', error);
        return res.status(500).json({ error: 'Failed to generate leave report' });
    }
}

export async function getPayrollReport(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const { month, year, department } = req.query;

        let sql = `SELECT p.*, e.name as employee_name, e.department, e.designation
               FROM payroll p
               JOIN employees e ON p.employee_id = e.id
               WHERE p.company_id = ?`;
        const params: any[] = [companyId];

        if (month) { sql += ' AND p.month = ?'; params.push(month); }
        if (year) { sql += ' AND p.year = ?'; params.push(year); }
        if (department) { sql += ' AND e.department = ?'; params.push(department); }

        sql += ' ORDER BY p.year DESC, p.month DESC, e.name ASC';

        const records = await query(sql, params);

        const summary = {
            total_employees: records.length,
            total_gross: records.reduce((s: number, r: any) => s + (parseFloat(r.gross_salary) || 0), 0),
            total_deductions: records.reduce((s: number, r: any) => s + (parseFloat(r.absent_deduction) || 0) + (parseFloat(r.leave_deduction) || 0), 0),
            total_overtime_pay: records.reduce((s: number, r: any) => s + (parseFloat(r.overtime_pay) || 0), 0),
            total_net: records.reduce((s: number, r: any) => s + (parseFloat(r.net_salary) || 0), 0),
        };

        return res.json({ report: records, summary });
    } catch (error) {
        console.error('Payroll report error:', error);
        return res.status(500).json({ error: 'Failed to generate payroll report' });
    }
}
