import { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { Holiday } from '../types';

export default function HolidaysPage() {
    const [holidays, setHolidays] = useState<Holiday[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const [form, setForm] = useState({ date: '', name: '' });

    const load = () => {
        api.getHolidays()
            .then(res => setHolidays(res.holidays))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editId) {
                await api.updateHoliday(editId, form);
            } else {
                await api.createHoliday(form);
            }
            setShowModal(false);
            setForm({ date: '', name: '' });
            setEditId(null);
            load();
        } catch (err: any) { alert(err.message); }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this holiday?')) return;
        try { await api.deleteHoliday(id); load(); } catch (err: any) { alert(err.message); }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Holidays</h1>
                    <p className="page-subtitle">Manage company holiday calendar</p>
                </div>
                <button className="btn btn-primary" onClick={() => { setForm({ date: '', name: '' }); setEditId(null); setShowModal(true); }}>+ Add Holiday</button>
            </div>

            <div className="table-container">
                <table className="data-table">
                    <thead><tr><th>Date</th><th>Holiday Name</th><th>Day</th><th>Actions</th></tr></thead>
                    <tbody>
                        {holidays.length === 0 ? (
                            <tr><td colSpan={4}><div className="empty-state"><h3>No holidays added</h3></div></td></tr>
                        ) : holidays.map(h => (
                            <tr key={h.id}>
                                <td style={{ fontWeight: 500 }}>{new Date(h.date).toLocaleDateString()}</td>
                                <td>{h.name}</td>
                                <td className="text-muted">{new Date(h.date).toLocaleDateString('en-US', { weekday: 'long' })}</td>
                                <td>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                        <button className="btn btn-ghost btn-sm" onClick={() => { setForm({ date: h.date.split('T')[0], name: h.name }); setEditId(h.id); setShowModal(true); }}>✏️</button>
                                        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(h.id)}>🗑️</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">{editId ? 'Edit' : 'Add'} Holiday</h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group"><label className="form-label">Date</label><input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required /></div>
                                <div className="form-group"><label className="form-label">Holiday Name</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Republic Day" required /></div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">{editId ? 'Update' : 'Add'} Holiday</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
