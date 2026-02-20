import { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { AdminDashboard } from '../types';

export default function DashboardPage() {
    const [data, setData] = useState<AdminDashboard | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.getAdminDashboard()
            .then(res => setData(res.dashboard))
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
    if (!data) return <div className="empty-state"><h3>Unable to load dashboard</h3></div>;

    const totalToday = data.today.present + data.today.late + data.today.on_leave + data.today.absent;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Admin Dashboard</h1>
                    <p className="page-subtitle">Overview of your company's attendance & payroll</p>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card" style={{ '--stat-color': 'var(--color-primary)' } as any}>
                    <div className="stat-icon primary">👥</div>
                    <div className="stat-content">
                        <div className="stat-label">Total Employees</div>
                        <div className="stat-value">{data.total_employees}</div>
                    </div>
                </div>
                <div className="stat-card" style={{ '--stat-color': 'var(--color-success)' } as any}>
                    <div className="stat-icon success">✅</div>
                    <div className="stat-content">
                        <div className="stat-label">Present Today</div>
                        <div className="stat-value">{data.today.present + data.today.late}</div>
                        <div className="stat-change text-success">{totalToday > 0 ? Math.round(((data.today.present + data.today.late) / totalToday) * 100) : 0}% attendance</div>
                    </div>
                </div>
                <div className="stat-card" style={{ '--stat-color': 'var(--color-warning)' } as any}>
                    <div className="stat-icon warning">⏳</div>
                    <div className="stat-content">
                        <div className="stat-label">Pending Leaves</div>
                        <div className="stat-value">{data.pending_leaves}</div>
                    </div>
                </div>
                <div className="stat-card" style={{ '--stat-color': 'var(--color-info)' } as any}>
                    <div className="stat-icon info">💰</div>
                    <div className="stat-content">
                        <div className="stat-label">Payroll This Month</div>
                        <div className="stat-value">₹{(data.payroll.total_payout || 0).toLocaleString()}</div>
                    </div>
                </div>
            </div>

            <div className="grid-2">
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Today's Attendance</h3>
                    </div>
                    <div className="card-body">
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)' }}>
                            <div style={{ padding: 'var(--spacing-md)', background: 'var(--color-success-light)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-success)' }}>{data.today.present}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--color-success)' }}>Present</div>
                            </div>
                            <div style={{ padding: 'var(--spacing-md)', background: 'var(--color-warning-light)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-warning)' }}>{data.today.late}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--color-warning)' }}>Late</div>
                            </div>
                            <div style={{ padding: 'var(--spacing-md)', background: 'var(--color-info-light)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-info)' }}>{data.today.on_leave}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--color-info)' }}>On Leave</div>
                            </div>
                            <div style={{ padding: 'var(--spacing-md)', background: 'var(--color-danger-light)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-danger)' }}>{data.today.absent}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--color-danger)' }}>Absent</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Department Distribution</h3>
                    </div>
                    <div className="card-body">
                        {data.departments.length === 0 ? (
                            <div className="empty-state"><p>No department data yet</p></div>
                        ) : (
                            <div>
                                {data.departments.map((dept, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: i < data.departments.length - 1 ? '1px solid var(--color-border-light)' : 'none' }}>
                                        <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>{dept.department || 'Unassigned'}</span>
                                        <span className="badge badge-info">{dept.count} employees</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="card mt-2">
                <div className="card-header">
                    <h3 className="card-title">Payroll Summary</h3>
                </div>
                <div className="card-body">
                    <div className="stats-grid">
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Gross Payout</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>₹{(data.payroll.total_payout || 0).toLocaleString()}</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Overtime Pay</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-success)' }}>₹{(data.payroll.total_overtime || 0).toLocaleString()}</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Deductions</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-danger)' }}>₹{(data.payroll.total_deductions || 0).toLocaleString()}</div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Employees Processed</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{data.payroll.employees_processed}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
