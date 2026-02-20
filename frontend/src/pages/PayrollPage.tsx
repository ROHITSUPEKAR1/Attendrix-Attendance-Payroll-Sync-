import { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { Payroll } from '../types';

export default function PayrollPage() {
    const [payroll, setPayroll] = useState<Payroll[]>([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [month, setMonth] = useState(new Date().getMonth() + 1);
    const [year, setYear] = useState(new Date().getFullYear());

    const load = () => {
        api.getPayroll(`month=${month}&year=${year}`)
            .then(res => setPayroll(res.payroll))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, [month, year]);

    const handleGenerate = async () => {
        if (!confirm(`Generate payroll for ${month}/${year}? This will recalculate all salaries.`)) return;
        setGenerating(true);
        try {
            await api.generatePayroll({ month, year });
            load();
        } catch (err: any) { alert(err.message); }
        finally { setGenerating(false); }
    };

    const totalNet = payroll.reduce((s, p) => s + (parseFloat(String(p.net_salary)) || 0), 0);
    const totalGross = payroll.reduce((s, p) => s + (parseFloat(String(p.gross_salary)) || 0), 0);

    const monthNames = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Payroll</h1>
                    <p className="page-subtitle">Salary computation & payout management</p>
                </div>
                <button className="btn btn-primary" onClick={handleGenerate} disabled={generating}>
                    {generating ? '⏳ Generating...' : '⚡ Generate Payroll'}
                </button>
            </div>

            <div className="filters-bar">
                <select value={month} onChange={e => setMonth(parseInt(e.target.value))} style={{ maxWidth: '160px' }}>
                    {monthNames.slice(1).map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
                </select>
                <select value={year} onChange={e => setYear(parseInt(e.target.value))} style={{ maxWidth: '120px' }}>
                    {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
            </div>

            <div className="stats-grid" style={{ marginBottom: 'var(--spacing-lg)' }}>
                <div className="stat-card" style={{ '--stat-color': 'var(--color-primary)' } as any}>
                    <div className="stat-icon primary">👥</div>
                    <div className="stat-content">
                        <div className="stat-label">Employees</div>
                        <div className="stat-value">{payroll.length}</div>
                    </div>
                </div>
                <div className="stat-card" style={{ '--stat-color': 'var(--color-info)' } as any}>
                    <div className="stat-icon info">💵</div>
                    <div className="stat-content">
                        <div className="stat-label">Total Gross</div>
                        <div className="stat-value">₹{totalGross.toLocaleString()}</div>
                    </div>
                </div>
                <div className="stat-card" style={{ '--stat-color': 'var(--color-success)' } as any}>
                    <div className="stat-icon success">💰</div>
                    <div className="stat-content">
                        <div className="stat-label">Total Net Payout</div>
                        <div className="stat-value">₹{totalNet.toLocaleString()}</div>
                    </div>
                </div>
            </div>

            <div className="table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Employee</th>
                            <th>Department</th>
                            <th>Working Days</th>
                            <th>Present</th>
                            <th>Absent</th>
                            <th>Overtime (h)</th>
                            <th>Gross</th>
                            <th>Deductions</th>
                            <th>OT Pay</th>
                            <th>Net Salary</th>
                        </tr>
                    </thead>
                    <tbody>
                        {payroll.length === 0 ? (
                            <tr><td colSpan={10}><div className="empty-state"><h3>No payroll data for {monthNames[month]} {year}</h3><p>Click "Generate Payroll" to calculate salaries</p></div></td></tr>
                        ) : payroll.map(p => (
                            <tr key={p.id}>
                                <td style={{ fontWeight: 600 }}>{p.employee_name}</td>
                                <td>{p.department || '—'}</td>
                                <td className="font-mono">{p.total_working_days}</td>
                                <td className="font-mono">{p.present_days}</td>
                                <td className="font-mono">{p.absent_days > 0 ? <span className="text-danger">{p.absent_days}</span> : '0'}</td>
                                <td className="font-mono">{p.overtime_hours > 0 ? <span className="text-success">{p.overtime_hours}</span> : '0'}</td>
                                <td className="font-mono">₹{parseFloat(String(p.gross_salary)).toLocaleString()}</td>
                                <td className="font-mono text-danger">₹{(parseFloat(String(p.absent_deduction)) + parseFloat(String(p.leave_deduction))).toLocaleString()}</td>
                                <td className="font-mono text-success">₹{parseFloat(String(p.overtime_pay)).toLocaleString()}</td>
                                <td className="font-mono" style={{ fontWeight: 700 }}>₹{parseFloat(String(p.net_salary)).toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
