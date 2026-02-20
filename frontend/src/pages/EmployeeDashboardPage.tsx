import { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { EmployeeDashboard } from '../types';
import { useAuth } from '../contexts/AuthContext';

export default function EmployeeDashboardPage() {
    const [data, setData] = useState<EmployeeDashboard | null>(null);
    const [loading, setLoading] = useState(true);
    const [clockingIn, setClockingIn] = useState(false);
    const [clockingOut, setClockingOut] = useState(false);
    const { user } = useAuth();

    const loadData = () => {
        api.getEmployeeDashboard()
            .then(res => setData(res.dashboard))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => { loadData(); }, []);

    const handleClockIn = async () => {
        setClockingIn(true);
        try {
            await api.checkIn();
            loadData();
        } catch (err: any) {
            alert(err.message);
        } finally {
            setClockingIn(false);
        }
    };

    const handleClockOut = async () => {
        setClockingOut(true);
        try {
            await api.checkOut();
            loadData();
        } catch (err: any) {
            alert(err.message);
        } finally {
            setClockingOut(false);
        }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
    if (!data) return <div className="empty-state"><h3>Unable to load dashboard</h3></div>;

    const hasClockIn = !!data.today_attendance?.clock_in_time;
    const hasClockOut = !!data.today_attendance?.clock_out_time;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Welcome, {user?.name || 'Employee'} 👋</h1>
                    <p className="page-subtitle">Your personal attendance & salary overview</p>
                </div>
                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                    {!hasClockIn && (
                        <button className="btn btn-success btn-lg" onClick={handleClockIn} disabled={clockingIn}>
                            {clockingIn ? '⏳ Clocking In...' : '🟢 Clock In'}
                        </button>
                    )}
                    {hasClockIn && !hasClockOut && (
                        <button className="btn btn-danger btn-lg" onClick={handleClockOut} disabled={clockingOut}>
                            {clockingOut ? '⏳ Clocking Out...' : '🔴 Clock Out'}
                        </button>
                    )}
                    {hasClockOut && (
                        <div className="badge badge-success" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                            ✅ Day Complete — {data.today_attendance?.total_hours || 0}h logged
                        </div>
                    )}
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card" style={{ '--stat-color': 'var(--color-success)' } as any}>
                    <div className="stat-icon success">✅</div>
                    <div className="stat-content">
                        <div className="stat-label">Present This Month</div>
                        <div className="stat-value">{data.month_summary.present}</div>
                    </div>
                </div>
                <div className="stat-card" style={{ '--stat-color': 'var(--color-warning)' } as any}>
                    <div className="stat-icon warning">⏰</div>
                    <div className="stat-content">
                        <div className="stat-label">Late This Month</div>
                        <div className="stat-value">{data.month_summary.late}</div>
                    </div>
                </div>
                <div className="stat-card" style={{ '--stat-color': 'var(--color-info)' } as any}>
                    <div className="stat-icon info">📅</div>
                    <div className="stat-content">
                        <div className="stat-label">Leaves Taken</div>
                        <div className="stat-value">{data.leaves.taken}</div>
                    </div>
                </div>
                <div className="stat-card" style={{ '--stat-color': 'var(--color-primary)' } as any}>
                    <div className="stat-icon primary">💰</div>
                    <div className="stat-content">
                        <div className="stat-label">Last Net Salary</div>
                        <div className="stat-value">₹{(data.latest_payroll?.net_salary || 0).toLocaleString()}</div>
                    </div>
                </div>
            </div>

            <div className="grid-2">
                <div className="card">
                    <div className="card-header"><h3 className="card-title">Today's Clock</h3></div>
                    <div className="card-body">
                        {data.today_attendance ? (
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-md)' }}>
                                    <div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Clock In</div>
                                        <div style={{ fontWeight: 600 }}>{data.today_attendance.clock_in_time ? new Date(data.today_attendance.clock_in_time).toLocaleTimeString() : '—'}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Clock Out</div>
                                        <div style={{ fontWeight: 600 }}>{data.today_attendance.clock_out_time ? new Date(data.today_attendance.clock_out_time).toLocaleTimeString() : '—'}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Hours</div>
                                        <div style={{ fontWeight: 600 }}>{data.today_attendance.total_hours || 0}h</div>
                                    </div>
                                </div>
                                <div className={`badge ${data.today_attendance.status === 'present' ? 'badge-success' : data.today_attendance.status === 'late' ? 'badge-warning' : 'badge-info'}`}>
                                    {data.today_attendance.status}
                                </div>
                            </div>
                        ) : (
                            <div className="empty-state" style={{ padding: 'var(--spacing-lg)' }}>
                                <p>No attendance recorded today</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="card">
                    <div className="card-header"><h3 className="card-title">Latest Payroll</h3></div>
                    <div className="card-body">
                        {data.latest_payroll ? (
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-sm)' }}>
                                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>Gross</span>
                                    <span style={{ fontWeight: 600 }}>₹{data.latest_payroll.gross_salary.toLocaleString()}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-sm)' }}>
                                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>Deductions</span>
                                    <span style={{ fontWeight: 600, color: 'var(--color-danger)' }}>
                                        -₹{(data.latest_payroll.absent_deduction + data.latest_payroll.leave_deduction).toLocaleString()}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-sm)' }}>
                                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>Overtime</span>
                                    <span style={{ fontWeight: 600, color: 'var(--color-success)' }}>+₹{data.latest_payroll.overtime_pay.toLocaleString()}</span>
                                </div>
                                <div style={{ borderTop: '1.5px solid var(--color-border)', paddingTop: 'var(--spacing-sm)', display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ fontWeight: 700 }}>Net Salary</span>
                                    <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>₹{data.latest_payroll.net_salary.toLocaleString()}</span>
                                </div>
                            </div>
                        ) : (
                            <div className="empty-state" style={{ padding: 'var(--spacing-lg)' }}>
                                <p>No payroll data available yet</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
