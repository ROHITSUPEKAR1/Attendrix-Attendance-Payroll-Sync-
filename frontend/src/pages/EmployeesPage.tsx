import { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { Employee } from '../types';

export default function EmployeesPage() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [form, setForm] = useState({
        name: '', email: '', phone: '', designation: '', department: '',
        joining_date: '', salary_per_month: '', salary_per_day: '', salary_per_hour: '',
        create_login: false, password: ''
    });

    const loadEmployees = () => {
        const params = search ? `search=${encodeURIComponent(search)}` : '';
        api.getEmployees(params)
            .then(res => setEmployees(res.employees))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => { loadEmployees(); }, [search]);

    const resetForm = () => {
        setForm({ name: '', email: '', phone: '', designation: '', department: '', joining_date: '', salary_per_month: '', salary_per_day: '', salary_per_hour: '', create_login: false, password: '' });
        setEditId(null);
    };

    const openAdd = () => { resetForm(); setShowModal(true); };
    const openEdit = (emp: Employee) => {
        setForm({
            name: emp.name, email: emp.email, phone: emp.phone || '', designation: emp.designation || '',
            department: emp.department || '', joining_date: emp.joining_date || '',
            salary_per_month: String(emp.salary_per_month || ''), salary_per_day: String(emp.salary_per_day || ''),
            salary_per_hour: String(emp.salary_per_hour || ''), create_login: false, password: ''
        });
        setEditId(emp.id);
        setShowModal(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const data = { ...form, salary_per_month: parseFloat(form.salary_per_month) || 0, salary_per_day: parseFloat(form.salary_per_day) || 0, salary_per_hour: parseFloat(form.salary_per_hour) || 0 };
            if (editId) {
                await api.updateEmployee(editId, data);
            } else {
                await api.createEmployee(data);
            }
            setShowModal(false);
            resetForm();
            loadEmployees();
        } catch (err: any) {
            alert(err.message);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Deactivate this employee?')) return;
        try {
            await api.deleteEmployee(id);
            loadEmployees();
        } catch (err: any) {
            alert(err.message);
        }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Employees</h1>
                    <p className="page-subtitle">Manage your team members</p>
                </div>
                <button className="btn btn-primary" onClick={openAdd}>+ Add Employee</button>
            </div>

            <div className="filters-bar">
                <input placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>

            <div className="table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Department</th>
                            <th>Designation</th>
                            <th>Monthly Salary</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {employees.length === 0 ? (
                            <tr><td colSpan={7}><div className="empty-state"><h3>No employees found</h3><p>Add your first employee to get started</p></div></td></tr>
                        ) : employees.map(emp => (
                            <tr key={emp.id}>
                                <td style={{ fontWeight: 600 }}>{emp.name}</td>
                                <td>{emp.email}</td>
                                <td>{emp.department || '—'}</td>
                                <td>{emp.designation || '—'}</td>
                                <td className="font-mono">₹{(emp.salary_per_month || 0).toLocaleString()}</td>
                                <td><span className={`badge ${emp.status === 'active' ? 'badge-success' : 'badge-danger'}`}>{emp.status}</span></td>
                                <td>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(emp)}>✏️</button>
                                        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(emp.id)}>🗑️</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
                        <div className="modal-header">
                            <h2 className="modal-title">{editId ? 'Edit Employee' : 'Add Employee'}</h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Full Name *</label>
                                        <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Email *</label>
                                        <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Phone</label>
                                        <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Department</label>
                                        <input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Designation</label>
                                        <input value={form.designation} onChange={e => setForm(f => ({ ...f, designation: e.target.value }))} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Joining Date</label>
                                        <input type="date" value={form.joining_date} onChange={e => setForm(f => ({ ...f, joining_date: e.target.value }))} />
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Monthly Salary (₹)</label>
                                        <input type="number" value={form.salary_per_month} onChange={e => setForm(f => ({ ...f, salary_per_month: e.target.value }))} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Daily Rate (₹)</label>
                                        <input type="number" value={form.salary_per_day} onChange={e => setForm(f => ({ ...f, salary_per_day: e.target.value }))} />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Hourly Rate (₹)</label>
                                        <input type="number" value={form.salary_per_hour} onChange={e => setForm(f => ({ ...f, salary_per_hour: e.target.value }))} />
                                    </div>
                                </div>
                                {!editId && (
                                    <div className="form-group">
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                            <input type="checkbox" checked={form.create_login} onChange={e => setForm(f => ({ ...f, create_login: e.target.checked }))} style={{ width: 'auto' }} />
                                            <span className="form-label" style={{ margin: 0 }}>Create login account</span>
                                        </label>
                                        {form.create_login && (
                                            <div style={{ marginTop: '8px' }}>
                                                <label className="form-label">Password</label>
                                                <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required={form.create_login} minLength={6} />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">{editId ? 'Update' : 'Add'} Employee</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
