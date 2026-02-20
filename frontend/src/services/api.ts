const API_BASE = 'http://localhost:5000/api';

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: { ...headers, ...options?.headers } as HeadersInit,
    });

    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.error || 'Something went wrong');
    }
    return data;
}

export const api = {
    // Auth
    login: (email: string, password: string) =>
        request<any>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    register: (data: any) =>
        request<any>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    getMe: () => request<any>('/auth/me'),

    // Company
    getCompany: () => request<any>('/company'),
    updateCompany: (data: any) =>
        request<any>('/company', { method: 'PUT', body: JSON.stringify(data) }),

    // Employees
    getEmployees: (params?: string) => request<any>(`/employees${params ? `?${params}` : ''}`),
    getEmployee: (id: string) => request<any>(`/employees/${id}`),
    createEmployee: (data: any) =>
        request<any>('/employees', { method: 'POST', body: JSON.stringify(data) }),
    updateEmployee: (id: string, data: any) =>
        request<any>(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteEmployee: (id: string) =>
        request<any>(`/employees/${id}`, { method: 'DELETE' }),

    // Attendance
    checkIn: () => request<any>('/attendance/checkin', { method: 'POST' }),
    checkOut: () => request<any>('/attendance/checkout', { method: 'POST' }),
    getAttendance: (params?: string) => request<any>(`/attendance${params ? `?${params}` : ''}`),
    getTodayAttendance: () => request<any>('/attendance/today'),
    updateAttendance: (id: string, data: any) =>
        request<any>(`/attendance/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

    // Leaves
    getLeaves: (params?: string) => request<any>(`/leaves${params ? `?${params}` : ''}`),
    applyLeave: (data: any) =>
        request<any>('/leaves', { method: 'POST', body: JSON.stringify(data) }),
    updateLeave: (id: string, data: any) =>
        request<any>(`/leaves/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

    // Holidays
    getHolidays: (params?: string) => request<any>(`/holidays${params ? `?${params}` : ''}`),
    createHoliday: (data: any) =>
        request<any>('/holidays', { method: 'POST', body: JSON.stringify(data) }),
    updateHoliday: (id: string, data: any) =>
        request<any>(`/holidays/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteHoliday: (id: string) =>
        request<any>(`/holidays/${id}`, { method: 'DELETE' }),

    // Payroll
    getPayroll: (params?: string) => request<any>(`/payroll${params ? `?${params}` : ''}`),
    generatePayroll: (data: any) =>
        request<any>('/payroll/generate', { method: 'POST', body: JSON.stringify(data) }),

    // Dashboard
    getAdminDashboard: () => request<any>('/dashboard/admin'),
    getEmployeeDashboard: () => request<any>('/dashboard/employee'),

    // Reports
    getAttendanceReport: (params?: string) => request<any>(`/reports/attendance${params ? `?${params}` : ''}`),
    getLeaveReport: (params?: string) => request<any>(`/reports/leave${params ? `?${params}` : ''}`),
    getPayrollReport: (params?: string) => request<any>(`/reports/payroll${params ? `?${params}` : ''}`),
};
