export interface User {
    id: string;
    email: string;
    role: 'super_admin' | 'company_admin' | 'manager' | 'employee';
    company_id: string;
    employee_id?: string;
    name?: string;
    company_name?: string;
}

export interface Company {
    id: string;
    name: string;
    industry: string;
    timezone: string;
    working_hours_per_day: number;
    working_days_per_week: number;
    overtime_rate: number;
}

export interface Employee {
    id: string;
    company_id: string;
    user_id?: string;
    name: string;
    email: string;
    phone?: string;
    designation?: string;
    department?: string;
    joining_date?: string;
    salary_per_month: number;
    salary_per_day: number;
    salary_per_hour: number;
    manager_id?: string;
    status: 'active' | 'inactive';
    created_at: string;
}

export interface Attendance {
    id: string;
    employee_id: string;
    company_id: string;
    date: string;
    clock_in_time?: string;
    clock_out_time?: string;
    total_hours: number;
    overtime_hours: number;
    status: 'present' | 'absent' | 'late' | 'half_day' | 'on_leave' | 'holiday';
    notes?: string;
    employee_name?: string;
    department?: string;
}

export interface Leave {
    id: string;
    employee_id: string;
    company_id: string;
    leave_type: 'casual' | 'sick' | 'paid' | 'unpaid' | 'maternity' | 'paternity' | 'other';
    start_date: string;
    end_date: string;
    reason?: string;
    status: 'pending' | 'approved' | 'rejected';
    approved_by?: string;
    employee_name?: string;
    department?: string;
    created_at: string;
}

export interface Holiday {
    id: string;
    company_id: string;
    date: string;
    name: string;
}

export interface Payroll {
    id: string;
    employee_id: string;
    company_id: string;
    month: number;
    year: number;
    total_working_days: number;
    present_days: number;
    absent_days: number;
    leave_days: number;
    unpaid_leave_days: number;
    holiday_days: number;
    overtime_hours: number;
    gross_salary: number;
    absent_deduction: number;
    leave_deduction: number;
    overtime_pay: number;
    net_salary: number;
    employee_name?: string;
    department?: string;
    designation?: string;
}

export interface AdminDashboard {
    total_employees: number;
    today: {
        present: number;
        late: number;
        on_leave: number;
        absent: number;
    };
    pending_leaves: number;
    payroll: {
        total_payout: number;
        total_overtime: number;
        total_deductions: number;
        employees_processed: number;
    };
    recent_attendance: Array<{
        date: string;
        present: number;
        absent: number;
        on_leave: number;
    }>;
    departments: Array<{
        department: string;
        count: number;
    }>;
}

export interface EmployeeDashboard {
    employee: Employee;
    today_attendance: Attendance | null;
    month_summary: {
        present: number;
        late: number;
        absent: number;
        on_leave: number;
        half_day: number;
    };
    leaves: {
        taken: number;
        pending: number;
    };
    latest_payroll: Payroll | null;
}
