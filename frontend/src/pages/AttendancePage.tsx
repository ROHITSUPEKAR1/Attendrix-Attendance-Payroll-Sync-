import { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { Attendance } from '../types';
import { useAuth } from '../contexts/AuthContext';

export default function AttendancePage() {
    const [records, setRecords] = useState<Attendance[]>([]);
    const [loading, setLoading] = useState(true);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const { isAdmin } = useAuth();

    const loadAttendance = () => {
        const params = new URLSearchParams();
        if (startDate) params.set('start_date', startDate);
        if (endDate) params.set('end_date', endDate);
        api.getAttendance(params.toString())
            .then(res => setRecords(res.attendance))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => { loadAttendance(); }, [startDate, endDate]);

    const statusBadge = (status: string) => {
        const map: Record<string, string> = { present: 'badge-success', late: 'badge-warning', absent: 'badge-danger', half_day: 'badge-warning', on_leave: 'badge-info', holiday: 'badge-info' };
        return <span className={`badge ${map[status] || 'badge-neutral'}`}>{status.replace('_', ' ')}</span>;
    };

    if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Attendance</h1>
                    <p className="page-subtitle">{isAdmin ? 'Company-wide attendance records' : 'Your attendance history'}</p>
                </div>
            </div>

            <div className="filters-bar">
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={{ maxWidth: '180px' }} />
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} style={{ maxWidth: '180px' }} />
                <button className="btn btn-outline btn-sm" onClick={() => { setStartDate(''); setEndDate(''); }}>Clear</button>
            </div>

            <div className="table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            {isAdmin && <th>Employee</th>}
                            {isAdmin && <th>Department</th>}
                            <th>Clock In</th>
                            <th>Clock Out</th>
                            <th>Hours</th>
                            <th>Overtime</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {records.length === 0 ? (
                            <tr><td colSpan={isAdmin ? 8 : 6}><div className="empty-state"><h3>No attendance records</h3></div></td></tr>
                        ) : records.map(rec => (
                            <tr key={rec.id}>
                                <td style={{ fontWeight: 500 }}>{new Date(rec.date).toLocaleDateString()}</td>
                                {isAdmin && <td>{rec.employee_name}</td>}
                                {isAdmin && <td>{rec.department || '—'}</td>}
                                <td>{rec.clock_in_time ? new Date(rec.clock_in_time).toLocaleTimeString() : '—'}</td>
                                <td>{rec.clock_out_time ? new Date(rec.clock_out_time).toLocaleTimeString() : '—'}</td>
                                <td className="font-mono">{rec.total_hours}h</td>
                                <td className="font-mono">{rec.overtime_hours > 0 ? `+${rec.overtime_hours}h` : '—'}</td>
                                <td>{statusBadge(rec.status)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
