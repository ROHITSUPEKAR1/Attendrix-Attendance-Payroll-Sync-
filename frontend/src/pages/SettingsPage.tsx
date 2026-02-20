import { useState, useEffect } from 'react';
import { api } from '../services/api';
import type { Company } from '../types';

export default function SettingsPage() {
    const [company, setCompany] = useState<Company | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({ name: '', industry: '', timezone: '', working_hours_per_day: '', working_days_per_week: '', overtime_rate: '' });

    useEffect(() => {
        api.getCompany()
            .then(res => {
                setCompany(res.company);
                setForm({
                    name: res.company.name || '', industry: res.company.industry || '',
                    timezone: res.company.timezone || 'Asia/Kolkata',
                    working_hours_per_day: String(res.company.working_hours_per_day || 8),
                    working_days_per_week: String(res.company.working_days_per_week || 5),
                    overtime_rate: String(res.company.overtime_rate || 1.5),
                });
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const data = {
                ...form,
                working_hours_per_day: parseFloat(form.working_hours_per_day),
                working_days_per_week: parseInt(form.working_days_per_week),
                overtime_rate: parseFloat(form.overtime_rate),
            };
            const res = await api.updateCompany(data);
            setCompany(res.company);
            alert('Settings saved successfully!');
        } catch (err: any) { alert(err.message); }
        finally { setSaving(false); }
    };

    if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Settings</h1>
                    <p className="page-subtitle">Configure your company profile and policies</p>
                </div>
            </div>

            <div className="card" style={{ maxWidth: '700px' }}>
                <div className="card-header"><h3 className="card-title">Company Settings</h3></div>
                <div className="card-body">
                    <form onSubmit={handleSave}>
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Company Name</label>
                                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Industry</label>
                                <select value={form.industry} onChange={e => setForm(f => ({ ...f, industry: e.target.value }))}>
                                    <option value="">Select</option>
                                    <option value="Technology">Technology</option>
                                    <option value="Finance">Finance</option>
                                    <option value="Healthcare">Healthcare</option>
                                    <option value="Education">Education</option>
                                    <option value="Manufacturing">Manufacturing</option>
                                    <option value="Retail">Retail</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Timezone</label>
                            <select value={form.timezone} onChange={e => setForm(f => ({ ...f, timezone: e.target.value }))}>
                                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                                <option value="America/New_York">America/New York (EST)</option>
                                <option value="Europe/London">Europe/London (GMT)</option>
                                <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                                <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                            </select>
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Working Hours / Day</label>
                                <input type="number" step="0.5" min="1" max="24" value={form.working_hours_per_day} onChange={e => setForm(f => ({ ...f, working_hours_per_day: e.target.value }))} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Working Days / Week</label>
                                <select value={form.working_days_per_week} onChange={e => setForm(f => ({ ...f, working_days_per_week: e.target.value }))}>
                                    <option value="5">5 Days (Mon-Fri)</option>
                                    <option value="6">6 Days (Mon-Sat)</option>
                                    <option value="7">7 Days</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Overtime Rate (multiplier)</label>
                                <input type="number" step="0.1" min="1" max="5" value={form.overtime_rate} onChange={e => setForm(f => ({ ...f, overtime_rate: e.target.value }))} />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            {saving ? 'Saving...' : 'Save Settings'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
