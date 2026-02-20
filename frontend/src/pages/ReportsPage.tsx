import { useState } from 'react';
import { api } from '../services/api';

type ReportType = 'attendance' | 'leave' | 'payroll';

export default function ReportsPage() {
    const [reportType, setReportType] = useState<ReportType>('attendance');
    const [data, setData] = useState<any>(null);
    const [summary, setSummary] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [filters, setFilters] = useState({ start_date: '', end_date: '', month: String(new Date().getMonth() + 1), year: String(new Date().getFullYear()), department: '' });

    const loadReport = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (reportType === 'attendance' || reportType === 'leave') {
                if (filters.start_date) params.set('start_date', filters.start_date);
                if (filters.end_date) params.set('end_date', filters.end_date);
            }
            if (reportType === 'payroll') {
                params.set('month', filters.month);
                params.set('year', filters.year);
            }
            if (filters.department) params.set('department', filters.department);

            let res;
            if (reportType === 'attendance') res = await api.getAttendanceReport(params.toString());
            else if (reportType === 'leave') res = await api.getLeaveReport(params.toString());
            else res = await api.getPayrollReport(params.toString());

            setData(res.report);
            setSummary(res.summary);
        } catch (err: any) { alert(err.message); }
        finally { setLoading(false); }
    };

    const exportCSV = () => {
        if (!data || !data.length) return;
        const headers = Object.keys(data[0]);
        const csv = [headers.join(','), ...data.map((row: any) => headers.map(h => `"${row[h] ?? ''}"`).join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${reportType}_report.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Reports</h1>
                    <p className="page-subtitle">Generate and export detailed reports</p>
                </div>
                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                    {data && <button className="btn btn-outline" onClick={exportCSV}>📥 Export CSV</button>}
                </div>
            </div>

            <div className="card" style={{ marginBottom: 'var(--spacing-lg)' }}>
                <div className="card-body">
                    <div className="filters-bar" style={{ marginBottom: 0 }}>
                        <select value={reportType} onChange={e => { setReportType(e.target.value as ReportType); setData(null); }} style={{ maxWidth: '180px' }}>
                            <option value="attendance">Attendance Report</option>
                            <option value="leave">Leave Report</option>
                            <option value="payroll">Payroll Report</option>
                        </select>
                        {(reportType === 'attendance' || reportType === 'leave') && (
                            <>
                                <input type="date" value={filters.start_date} onChange={e => setFilters(f => ({ ...f, start_date: e.target.value }))} style={{ maxWidth: '160px' }} />
                                <input type="date" value={filters.end_date} onChange={e => setFilters(f => ({ ...f, end_date: e.target.value }))} style={{ maxWidth: '160px' }} />
                            </>
                        )}
                        {reportType === 'payroll' && (
                            <>
                                <select value={filters.month} onChange={e => setFilters(f => ({ ...f, month: e.target.value }))} style={{ maxWidth: '140px' }}>
                                    {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                                </select>
                                <select value={filters.year} onChange={e => setFilters(f => ({ ...f, year: e.target.value }))} style={{ maxWidth: '100px' }}>
                                    {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
                                </select>
                            </>
                        )}
                        <input placeholder="Department" value={filters.department} onChange={e => setFilters(f => ({ ...f, department: e.target.value }))} style={{ maxWidth: '160px' }} />
                        <button className="btn btn-primary" onClick={loadReport} disabled={loading}>{loading ? 'Loading...' : 'Generate Report'}</button>
                    </div>
                </div>
            </div>

            {summary && (
                <div className="stats-grid" style={{ marginBottom: 'var(--spacing-lg)' }}>
                    {Object.entries(summary).map(([key, val]) => (
                        <div className="stat-card" key={key}>
                            <div className="stat-content">
                                <div className="stat-label">{key.replace(/_/g, ' ')}</div>
                                <div className="stat-value">{typeof val === 'number' && key.includes('total') && !key.includes('record') && !key.includes('employee') ? `₹${(val as number).toLocaleString()}` : String(val)}</div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {data && data.length > 0 && (
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                {reportType === 'attendance' && <><th>Date</th><th>Employee</th><th>Department</th><th>Clock In</th><th>Clock Out</th><th>Hours</th><th>OT</th><th>Status</th></>}
                                {reportType === 'leave' && <><th>Employee</th><th>Department</th><th>Type</th><th>From</th><th>To</th><th>Status</th></>}
                                {reportType === 'payroll' && <><th>Employee</th><th>Department</th><th>Working Days</th><th>Present</th><th>Absent</th><th>Gross</th><th>Deductions</th><th>Net</th></>}
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((row: any, i: number) => (
                                <tr key={i}>
                                    {reportType === 'attendance' && (
                                        <><td>{new Date(row.date).toLocaleDateString()}</td><td>{row.employee_name}</td><td>{row.department || '—'}</td><td>{row.clock_in_time ? new Date(row.clock_in_time).toLocaleTimeString() : '—'}</td><td>{row.clock_out_time ? new Date(row.clock_out_time).toLocaleTimeString() : '—'}</td><td className="font-mono">{row.total_hours}h</td><td className="font-mono">{row.overtime_hours}h</td><td><span className={`badge ${row.status === 'present' ? 'badge-success' : row.status === 'late' ? 'badge-warning' : row.status === 'absent' ? 'badge-danger' : 'badge-info'}`}>{row.status}</span></td></>
                                    )}
                                    {reportType === 'leave' && (
                                        <><td>{row.employee_name}</td><td>{row.department || '—'}</td><td><span className="badge badge-info">{row.leave_type}</span></td><td>{new Date(row.start_date).toLocaleDateString()}</td><td>{new Date(row.end_date).toLocaleDateString()}</td><td><span className={`badge ${row.status === 'approved' ? 'badge-success' : row.status === 'pending' ? 'badge-warning' : 'badge-danger'}`}>{row.status}</span></td></>
                                    )}
                                    {reportType === 'payroll' && (
                                        <><td>{row.employee_name}</td><td>{row.department || '—'}</td><td className="font-mono">{row.total_working_days}</td><td className="font-mono">{row.present_days}</td><td className="font-mono">{row.absent_days}</td><td className="font-mono">₹{parseFloat(row.gross_salary).toLocaleString()}</td><td className="font-mono text-danger">₹{(parseFloat(row.absent_deduction) + parseFloat(row.leave_deduction)).toLocaleString()}</td><td className="font-mono" style={{ fontWeight: 700 }}>₹{parseFloat(row.net_salary).toLocaleString()}</td></>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {data && data.length === 0 && <div className="empty-state"><h3>No data found</h3><p>Try adjusting your filters</p></div>}
        </div>
    );
}
