import { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { Leave } from '../types';
import { useAuth } from '../contexts/AuthContext';

export default function LeavesPage() {
    const [leaves, setLeaves] = useState<Leave[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({ leave_type: 'casual', start_date: '', end_date: '', reason: '' });
    const { isAdmin, isManager } = useAuth();

    const loadLeaves = () => {
        api.getLeaves()
            .then(res => setLeaves(res.leaves))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => { loadLeaves(); }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.applyLeave(form);
            setShowModal(false);
            setForm({ leave_type: 'casual', start_date: '', end_date: '', reason: '' });
            loadLeaves();
        } catch (err: any) { alert(err.message); }
    };

    const handleAction = async (id: string, status: 'approved' | 'rejected') => {
        try {
            await api.updateLeave(id, { status });
            loadLeaves();
        } catch (err: any) { alert(err.message); }
    };

    const statusBadge = (s: string) => {
        const map: Record<string, string> = { pending: 'badge-warning', approved: 'badge-success', rejected: 'badge-danger' };
        return <span className={`badge ${map[s]}`}>{s}</span>;
    };

    if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Leaves</h1>
                    <p className="page-subtitle">{isAdmin ? 'Manage employee leave requests' : 'Your leave requests'}</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Apply Leave</button>
            </div>

            <div className="table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            {isManager && <th>Employee</th>}
                            <th>Type</th>
                            <th>From</th>
                            <th>To</th>
                            <th>Reason</th>
                            <th>Status</th>
                            {isManager && <th>Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {leaves.length === 0 ? (
                            <tr><td colSpan={isManager ? 7 : 5}><div className="empty-state"><h3>No leave requests</h3></div></td></tr>
                        ) : leaves.map(l => (
                            <tr key={l.id}>
                                {isManager && <td style={{ fontWeight: 500 }}>{l.employee_name}</td>}
                                <td><span className="badge badge-info">{l.leave_type}</span></td>
                                <td>{new Date(l.start_date).toLocaleDateString()}</td>
                                <td>{new Date(l.end_date).toLocaleDateString()}</td>
                                <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.reason || '—'}</td>
                                <td>{statusBadge(l.status)}</td>
                                {isManager && (
                                    <td>
                                        {l.status === 'pending' && (
                                            <div style={{ display: 'flex', gap: '4px' }}>
                                                <button className="btn btn-success btn-sm" onClick={() => handleAction(l.id, 'approved')}>✓</button>
                                                <button className="btn btn-danger btn-sm" onClick={() => handleAction(l.id, 'rejected')}>✗</button>
                                            </div>
                                        )}
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">Apply for Leave</h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label">Leave Type</label>
                                    <select value={form.leave_type} onChange={e => setForm(f => ({ ...f, leave_type: e.target.value }))}>
                                        <option value="casual">Casual</option>
                                        <option value="sick">Sick</option>
                                        <option value="paid">Paid</option>
                                        <option value="unpaid">Unpaid</option>
                                        <option value="maternity">Maternity</option>
                                        <option value="paternity">Paternity</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div className="form-row">
                                    <div className="form-group"><label className="form-label">From</label><input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} required /></div>
                                    <div className="form-group"><label className="form-label">To</label><input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} required /></div>
                                </div>
                                <div className="form-group"><label className="form-label">Reason</label><textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} rows={3} style={{ resize: 'vertical' }} /></div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">Submit Request</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
