import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, execute } from '../config/database';

/**
 * Payroll Calculation Engine
 *
 * net_salary = gross_salary - absent_deduction - unpaid_leave_deduction + overtime_pay
 *
 * salary_per_day = monthly_salary / total_working_days
 * absent_deduction = absent_days × salary_per_day
 * unpaid_leave_deduction = unpaid_leave_days × salary_per_day
 * overtime_pay = overtime_hours × (salary_per_hour × overtime_rate)
 */

export async function generatePayroll(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const { month, year, employee_id } = req.body;

        if (!month || !year) {
            return res.status(400).json({ error: 'Month and year are required' });
        }

        // Get company settings
        const company = await queryOne<any>('SELECT * FROM companies WHERE id = ?', [companyId]);
        if (!company) {
            return res.status(404).json({ error: 'Company not found' });
        }

        const overtimeRate = parseFloat(company.overtime_rate) || 1.5;
        const workingDaysPerWeek = parseInt(company.working_days_per_week) || 5;

        // Calculate total working days in the month (excluding weekends)
        const daysInMonth = new Date(year, month, 0).getDate();
        let totalWorkingDays = 0;
        for (let d = 1; d <= daysInMonth; d++) {
            const date = new Date(year, month - 1, d);
            const dayOfWeek = date.getDay();
            // If 5-day week: Mon-Fri (1-5). If 6-day: Mon-Sat (1-6)
            if (workingDaysPerWeek === 5 && dayOfWeek >= 1 && dayOfWeek <= 5) totalWorkingDays++;
            else if (workingDaysPerWeek === 6 && dayOfWeek >= 1 && dayOfWeek <= 6) totalWorkingDays++;
            else if (workingDaysPerWeek === 7) totalWorkingDays++;
        }

        // Get holidays for this month
        const holidays = await query<any>(
            'SELECT * FROM holidays WHERE company_id = ? AND MONTH(date) = ? AND YEAR(date) = ?',
            [companyId, month, year]
        );
        const holidayDates = new Set(holidays.map((h: any) => h.date?.toISOString?.().split('T')[0] || h.date));

        // Get employees
        let employeeSql = "SELECT * FROM employees WHERE company_id = ? AND status = 'active'";
        const employeeParams: any[] = [companyId];
        if (employee_id) {
            employeeSql += ' AND id = ?';
            employeeParams.push(employee_id);
        }
        const employees = await query<any>(employeeSql, employeeParams);

        const payrollRecords = [];

        for (const emp of employees) {
            // Get attendance for this employee in this month
            const attendance = await query<any>(
                'SELECT * FROM attendance WHERE employee_id = ? AND MONTH(date) = ? AND YEAR(date) = ?',
                [emp.id, month, year]
            );

            // Get leaves for this employee in this month
            const leaves = await query<any>(
                `SELECT * FROM leaves WHERE employee_id = ? AND status = 'approved'
         AND ((MONTH(start_date) = ? AND YEAR(start_date) = ?)
           OR (MONTH(end_date) = ? AND YEAR(end_date) = ?))`,
                [emp.id, month, year, month, year]
            );

            // Count present days and overtime
            let presentDays = 0;
            let overtimeHours = 0;
            const attendanceMap = new Map<string, any>();

            for (const att of attendance) {
                const dateKey = att.date?.toISOString?.().split('T')[0] || att.date;
                attendanceMap.set(dateKey, att);
                if (['present', 'late'].includes(att.status)) {
                    presentDays++;
                    overtimeHours += parseFloat(att.overtime_hours) || 0;
                } else if (att.status === 'half_day') {
                    presentDays += 0.5;
                }
            }

            // Count holiday days (that fall on working days)
            let holidayCount = 0;
            for (const hDate of holidayDates) {
                const d = new Date(hDate);
                const dow = d.getDay();
                if (workingDaysPerWeek === 5 && dow >= 1 && dow <= 5) holidayCount++;
                else if (workingDaysPerWeek === 6 && dow >= 1 && dow <= 6) holidayCount++;
                else if (workingDaysPerWeek === 7) holidayCount++;
            }

            // Count leave days
            let totalLeaveDays = 0;
            let unpaidLeaveDays = 0;
            for (const leave of leaves) {
                const start = new Date(leave.start_date);
                const end = new Date(leave.end_date);
                for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                    if (d.getMonth() + 1 === month && d.getFullYear() === year) {
                        totalLeaveDays++;
                        if (leave.leave_type === 'unpaid') {
                            unpaidLeaveDays++;
                        }
                    }
                }
            }

            // Calculate salary
            const monthlySalary = parseFloat(emp.salary_per_month) || 0;
            const salaryPerDay = totalWorkingDays > 0 ? monthlySalary / totalWorkingDays : 0;
            const salaryPerHour = parseFloat(emp.salary_per_hour) || (salaryPerDay / 8);

            const effectiveWorkingDays = totalWorkingDays - holidayCount;
            const absentDays = Math.max(0, effectiveWorkingDays - presentDays - totalLeaveDays);

            const absentDeduction = Math.round(absentDays * salaryPerDay * 100) / 100;
            const leaveDeduction = Math.round(unpaidLeaveDays * salaryPerDay * 100) / 100;
            const overtimePay = Math.round(overtimeHours * salaryPerHour * overtimeRate * 100) / 100;
            const grossSalary = monthlySalary;
            const netSalary = Math.round((grossSalary - absentDeduction - leaveDeduction + overtimePay) * 100) / 100;

            const payrollId = uuidv4();

            // Delete existing payroll for this employee/month/year if regenerating
            await execute(
                'DELETE FROM payroll WHERE employee_id = ? AND month = ? AND year = ?',
                [emp.id, month, year]
            );

            await execute(
                `INSERT INTO payroll (id, employee_id, company_id, month, year, total_working_days,
         present_days, absent_days, leave_days, unpaid_leave_days, holiday_days,
         overtime_hours, gross_salary, absent_deduction, leave_deduction, overtime_pay, net_salary)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [payrollId, emp.id, companyId, month, year, totalWorkingDays,
                    presentDays, absentDays, totalLeaveDays, unpaidLeaveDays, holidayCount,
                    overtimeHours, grossSalary, absentDeduction, leaveDeduction, overtimePay, netSalary]
            );

            payrollRecords.push({
                id: payrollId,
                employee_id: emp.id,
                employee_name: emp.name,
                department: emp.department,
                month, year,
                total_working_days: totalWorkingDays,
                present_days: presentDays,
                absent_days: absentDays,
                leave_days: totalLeaveDays,
                unpaid_leave_days: unpaidLeaveDays,
                holiday_days: holidayCount,
                overtime_hours: overtimeHours,
                gross_salary: grossSalary,
                absent_deduction: absentDeduction,
                leave_deduction: leaveDeduction,
                overtime_pay: overtimePay,
                net_salary: netSalary,
            });
        }

        return res.status(201).json({
            message: `Payroll generated for ${payrollRecords.length} employees`,
            payroll: payrollRecords,
        });
    } catch (error) {
        console.error('Generate payroll error:', error);
        return res.status(500).json({ error: 'Failed to generate payroll' });
    }
}

export async function getPayroll(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const { month, year, employee_id } = req.query;

        let sql = `SELECT p.*, e.name as employee_name, e.department, e.designation
               FROM payroll p
               JOIN employees e ON p.employee_id = e.id
               WHERE p.company_id = ?`;
        const params: any[] = [companyId];

        if (req.user!.role === 'employee') {
            sql += ' AND p.employee_id = ?';
            params.push(req.user!.employee_id);
        } else if (employee_id) {
            sql += ' AND p.employee_id = ?';
            params.push(employee_id);
        }

        if (month) {
            sql += ' AND p.month = ?';
            params.push(month);
        }
        if (year) {
            sql += ' AND p.year = ?';
            params.push(year);
        }

        sql += ' ORDER BY p.year DESC, p.month DESC, e.name ASC';

        const payroll = await query(sql, params);
        return res.json({ payroll });
    } catch (error) {
        console.error('Get payroll error:', error);
        return res.status(500).json({ error: 'Failed to get payroll' });
    }
}

export async function getPayrollById(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const companyId = req.user!.company_id;

        const record = await queryOne(
            `SELECT p.*, e.name as employee_name, e.department, e.designation, e.email
       FROM payroll p
       JOIN employees e ON p.employee_id = e.id
       WHERE p.id = ? AND p.company_id = ?`,
            [id, companyId]
        );

        if (!record) {
            return res.status(404).json({ error: 'Payroll record not found' });
        }

        return res.json({ payroll: record });
    } catch (error) {
        console.error('Get payroll by id error:', error);
        return res.status(500).json({ error: 'Failed to get payroll record' });
    }
}
