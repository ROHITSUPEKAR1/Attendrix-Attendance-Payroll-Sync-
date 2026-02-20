import { Request, Response } from 'express';
import { query, queryOne, execute } from '../config/database';

export async function getCompany(req: Request, res: Response) {
    try {
        const company = await queryOne('SELECT * FROM companies WHERE id = ?', [req.user!.company_id]);
        if (!company) {
            return res.status(404).json({ error: 'Company not found' });
        }
        return res.json({ company });
    } catch (error) {
        console.error('Get company error:', error);
        return res.status(500).json({ error: 'Failed to get company' });
    }
}

export async function updateCompany(req: Request, res: Response) {
    try {
        const { name, industry, timezone, working_hours_per_day, working_days_per_week, overtime_rate } = req.body;
        const companyId = req.user!.company_id;

        await execute(
            `UPDATE companies SET name = COALESCE(?, name), industry = COALESCE(?, industry),
       timezone = COALESCE(?, timezone), working_hours_per_day = COALESCE(?, working_hours_per_day),
       working_days_per_week = COALESCE(?, working_days_per_week), overtime_rate = COALESCE(?, overtime_rate)
       WHERE id = ?`,
            [name, industry, timezone, working_hours_per_day, working_days_per_week, overtime_rate, companyId]
        );

        const company = await queryOne('SELECT * FROM companies WHERE id = ?', [companyId]);
        return res.json({ message: 'Company updated successfully', company });
    } catch (error) {
        console.error('Update company error:', error);
        return res.status(500).json({ error: 'Failed to update company' });
    }
}
