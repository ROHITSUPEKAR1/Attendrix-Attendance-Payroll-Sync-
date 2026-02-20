import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne, execute } from '../config/database';

export async function getHolidays(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const { year } = req.query;

        let sql = 'SELECT * FROM holidays WHERE company_id = ?';
        const params: any[] = [companyId];

        if (year) {
            sql += ' AND YEAR(date) = ?';
            params.push(year);
        }

        sql += ' ORDER BY date ASC';

        const holidays = await query(sql, params);
        return res.json({ holidays });
    } catch (error) {
        console.error('Get holidays error:', error);
        return res.status(500).json({ error: 'Failed to get holidays' });
    }
}

export async function createHoliday(req: Request, res: Response) {
    try {
        const companyId = req.user!.company_id;
        const { date, name } = req.body;

        if (!date || !name) {
            return res.status(400).json({ error: 'Date and name are required' });
        }

        const id = uuidv4();
        await execute(
            'INSERT INTO holidays (id, company_id, date, name) VALUES (?, ?, ?, ?)',
            [id, companyId, date, name]
        );

        const holiday = await queryOne('SELECT * FROM holidays WHERE id = ?', [id]);
        return res.status(201).json({ message: 'Holiday created', holiday });
    } catch (error: any) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Holiday already exists for this date' });
        }
        console.error('Create holiday error:', error);
        return res.status(500).json({ error: 'Failed to create holiday' });
    }
}

export async function updateHoliday(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const companyId = req.user!.company_id;
        const { date, name } = req.body;

        const existing = await queryOne('SELECT id FROM holidays WHERE id = ? AND company_id = ?', [id, companyId]);
        if (!existing) {
            return res.status(404).json({ error: 'Holiday not found' });
        }

        await execute(
            'UPDATE holidays SET date = COALESCE(?, date), name = COALESCE(?, name) WHERE id = ?',
            [date, name, id]
        );

        const holiday = await queryOne('SELECT * FROM holidays WHERE id = ?', [id]);
        return res.json({ message: 'Holiday updated', holiday });
    } catch (error) {
        console.error('Update holiday error:', error);
        return res.status(500).json({ error: 'Failed to update holiday' });
    }
}

export async function deleteHoliday(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const companyId = req.user!.company_id;

        await execute('DELETE FROM holidays WHERE id = ? AND company_id = ?', [id, companyId]);
        return res.json({ message: 'Holiday deleted' });
    } catch (error) {
        console.error('Delete holiday error:', error);
        return res.status(500).json({ error: 'Failed to delete holiday' });
    }
}
