import { Request, Response } from 'express';
import { query, queryOne } from '../config/database';

export async function getAdminDashboard(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const today = new Date().toISOString().split('T')[0];
        const currentMonth = new Date().getMonth() + 1;
        const currentYear = new Date().getFullYear();

        // Total employees
        const empCount = await queryOne<any>(
            "SELECT COUNT(*) as count FROM employees WHERE company_id = ? AND status = 'active'",
            [companyId]
        );

        // Today's attendance summary
        const todayAttendance = await query<any>(
            `SELECT status, COUNT(*) as count FROM attendance
       WHERE company_id = ? AND date = ? GROUP BY status`,
            [companyId, today]
        );

        const totalPresent = todayAttendance.find((a: any) => a.status === 'present')?.count || 0;
        const totalLate = todayAttendance.find((a: any) => a.status === 'late')?.count || 0;
        const totalOnLeave = todayAttendance.find((a: any) => a.status === 'on_leave')?.count || 0;

        // Pending leave requests
        const pendingLeaves = await queryOne<any>(
            "SELECT COUNT(*) as count FROM leaves WHERE company_id = ? AND status = 'pending'",
            [companyId]
        );

        // Monthly payroll summary
        const payrollSummary = await queryOne<any>(
            `SELECT SUM(net_salary) as total_payout, SUM(overtime_pay) as total_overtime,
       SUM(absent_deduction + leave_deduction) as total_deductions, COUNT(*) as count
       FROM payroll WHERE company_id = ? AND month = ? AND year = ?`,
            [companyId, currentMonth, currentYear]
        );

        // Recent attendance (last 7 days)
        const recentAttendance = await query<any>(
            `SELECT date, COUNT(CASE WHEN status IN ('present', 'late') THEN 1 END) as present,
       COUNT(CASE WHEN status = 'absent' THEN 1 END) as absent,
       COUNT(CASE WHEN status = 'on_leave' THEN 1 END) as on_leave
       FROM attendance WHERE company_id = ? AND date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
       GROUP BY date ORDER BY date ASC`,
            [companyId]
        );

        // Department distribution
        const departments = await query<any>(
            `SELECT department, COUNT(*) as count FROM employees
       WHERE company_id = ? AND status = 'active' AND department IS NOT NULL
       GROUP BY department ORDER BY count DESC`,
            [companyId]
        );

        return res.json({
            dashboard: {
                total_employees: empCount?.count || 0,
                today: {
                    present: totalPresent,
                    late: totalLate,
                    on_leave: totalOnLeave,
                    absent: (empCount?.count || 0) - totalPresent - totalLate - totalOnLeave,
                },
                pending_leaves: pendingLeaves?.count || 0,
                payroll: {
                    total_payout: payrollSummary?.total_payout || 0,
                    total_overtime: payrollSummary?.total_overtime || 0,
                    total_deductions: payrollSummary?.total_deductions || 0,
                    employees_processed: payrollSummary?.count || 0,
                },
                recent_attendance: recentAttendance,
                departments,
            },
        });
    } catch (error) {
        console.error('Admin dashboard error:', error);
        return res.status(500).json({ error: 'Failed to get dashboard data' });
    }
}

export async function getEmployeeDashboard(req: Request, res: Response) {
    try {
        const employeeId = req.user!.employee_id;
        const companyId = req.user!.company_id;
        const today = new Date().toISOString().split('T')[0];
        const currentMonth = new Date().getMonth() + 1;
        const currentYear = new Date().getFullYear();

        // Today's attendance
        const todayAttendance = await queryOne(
            'SELECT * FROM attendance WHERE employee_id = ? AND date = ?',
            [employeeId, today]
        );

        // This month's attendance summary
        const monthAttendance = await query<any>(
            `SELECT status, COUNT(*) as count FROM attendance
       WHERE employee_id = ? AND MONTH(date) = ? AND YEAR(date) = ?
       GROUP BY status`,
            [employeeId, currentMonth, currentYear]
        );

        // Leave balance (this year)
        const leavesTaken = await queryOne<any>(
            `SELECT COUNT(*) as count FROM leaves
       WHERE employee_id = ? AND status = 'approved' AND YEAR(start_date) = ?`,
            [employeeId, currentYear]
        );

        const pendingLeaves = await queryOne<any>(
            `SELECT COUNT(*) as count FROM leaves
       WHERE employee_id = ? AND status = 'pending'`,
            [employeeId]
        );

        // Latest payroll
        const latestPayroll = await queryOne(
            `SELECT * FROM payroll WHERE employee_id = ?
       ORDER BY year DESC, month DESC LIMIT 1`,
            [employeeId]
        );

        // Employee info
        const employee = await queryOne(
            'SELECT * FROM employees WHERE id = ?',
            [employeeId]
        );

        return res.json({
            dashboard: {
                employee,
                today_attendance: todayAttendance,
                month_summary: {
                    present: monthAttendance.find((a: any) => a.status === 'present')?.count || 0,
                    late: monthAttendance.find((a: any) => a.status === 'late')?.count || 0,
                    absent: monthAttendance.find((a: any) => a.status === 'absent')?.count || 0,
                    on_leave: monthAttendance.find((a: any) => a.status === 'on_leave')?.count || 0,
                    half_day: monthAttendance.find((a: any) => a.status === 'half_day')?.count || 0,
                },
                leaves: {
                    taken: leavesTaken?.count || 0,
                    pending: pendingLeaves?.count || 0,
                },
                latest_payroll: latestPayroll,
            },
        });
    } catch (error) {
        console.error('Employee dashboard error:', error);
        return res.status(500).json({ error: 'Failed to get dashboard data' });
    }
}
