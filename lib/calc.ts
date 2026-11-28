export const DAD_TOTAL = 59190;
export const DI_TOTAL = 155026;
export const MONTHS = 18;
// Fraction of monthly salary allocated to debt repayment
export const DEBT_RATIO = 0.75;

export const MONTH_NAMES = [
  'Nov-26','Dec-26','Jan-27','Feb-27','Mar-27','Apr-27',
  'May-27','Jun-27','Jul-27','Aug-27','Sep-27','Oct-27',
  'Nov-27','Dec-27','Jan-28','Feb-28','Mar-28','Apr-28',
];

export interface SalaryTier {
  id: number;
  from_month_index: number;
  monthly_salary: number;
  notes: string;
}

export interface MonthEntry {
  month_index: number;
  other_income: number;
  actual_debt_paid: number;
  rent: number;
  food: number;
  electricity: number;
  mobile: number;
  other_expense: number;
  actual_ef: number;
  actual_savings: number;
}

export interface Loan {
  id: number;
  name: string;
  lender: string;
  principal: number;
  annual_rate: number;
  tenure_months: number;
  start_month_index: number;
}

export interface FriendDue {
  id: number;
  type: 'gave' | 'owe';
  name: string;
  amount: number;
  amount_returned: number;
  notes: string;
  reason: string;
  transaction_date: string;
  created_at: string;
}

export interface LoanEMI {
  loanId: number;
  loanName: string;
  emi: number;
}

export interface ComputedMonth {
  monthIndex: number;
  monthName: string;
  plannedSalary: number;
  plannedDebt: number;
  otherIncome: number;
  actualDebtPaid: number;
  rent: number;
  food: number;
  electricity: number;
  mobile: number;
  otherExpense: number;
  actualEF: number;
  actualSavings: number;
  totalIncome: number;
  toDad: number;
  toDi: number;
  dadBalance: number;
  diBalance: number;
  totalDebtBalance: number;
  loanEMIs: LoanEMI[];
  totalEMIs: number;
  totalExpenses: number;
  netAvailable: number;
  suggestedEF: number;
  suggestedSavings: number;
  unallocated: number;
  hasEntry: boolean;
}

export function salaryForMonth(monthIndex: number, tiers: SalaryTier[]): number {
  const sorted = [...tiers].sort((a, b) => a.from_month_index - b.from_month_index);
  let salary = 0;
  for (const t of sorted) {
    if (t.from_month_index <= monthIndex) salary = t.monthly_salary;
  }
  return salary;
}

export function splitDebt(amount: number, dadRem: number, diRem: number) {
  const half = amount / 2;
  const toDad = Math.min(half + Math.max(0, half - diRem), dadRem);
  const toDi = Math.min(half + Math.max(0, half - dadRem), diRem);
  return { toDad: Math.round(toDad), toDi: Math.round(toDi) };
}

export function calcEMI(principal: number, annualRate: number, tenureMonths: number): number {
  if (annualRate === 0) return Math.round(principal / tenureMonths);
  const r = annualRate / 12 / 100;
  return Math.round((principal * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1));
}

export function computeAllMonths(
  tiers: SalaryTier[],
  entries: Partial<MonthEntry>[],
  loans: Loan[]
): ComputedMonth[] {
  const entryMap = new Map(entries.map(e => [e.month_index!, e]));
  const result: ComputedMonth[] = [];
  const totalDebt = DAD_TOTAL + DI_TOTAL;

  // Track both actual paid (from entries) and planned paid (for projections)
  let actualDadPaid = 0;
  let actualDiPaid = 0;
  let plannedDadPaid = 0;
  let plannedDiPaid = 0;

  for (let i = 1; i <= MONTHS; i++) {
    const entry = entryMap.get(i);
    const hasEntry = !!entry;

    const plannedSalary = salaryForMonth(i, tiers);

    // Dynamic planned debt: DEBT_RATIO of salary, capped at remaining debt
    const plannedRemaining = Math.max(0, totalDebt - plannedDadPaid - plannedDiPaid);
    const plannedDebt = Math.min(plannedRemaining, Math.floor(plannedSalary * DEBT_RATIO));

    // Advance planned running totals
    const pDadRem = Math.max(0, DAD_TOTAL - plannedDadPaid);
    const pDiRem  = Math.max(0, DI_TOTAL  - plannedDiPaid);
    const { toDad: pToDad, toDi: pToDi } = splitDebt(plannedDebt, pDadRem, pDiRem);
    plannedDadPaid += pToDad;
    plannedDiPaid  += pToDi;

    const otherIncome = entry?.other_income ?? 0;
    const actualDebtPaid = entry?.actual_debt_paid ?? 0;
    const rent = entry?.rent ?? 0;
    const food = entry?.food ?? 0;
    const electricity = entry?.electricity ?? 0;
    const mobile = entry?.mobile ?? 0;
    const otherExpense = entry?.other_expense ?? 0;
    const actualEF = entry?.actual_ef ?? 0;
    const actualSavings = entry?.actual_savings ?? 0;

    // Actual paid split (only advances when entry exists)
    const aDadRem = Math.max(0, DAD_TOTAL - actualDadPaid);
    const aDiRem  = Math.max(0, DI_TOTAL  - actualDiPaid);
    const { toDad: aToDad, toDi: aToDi } = hasEntry
      ? splitDebt(actualDebtPaid, aDadRem, aDiRem)
      : { toDad: 0, toDi: 0 };
    if (hasEntry) {
      actualDadPaid += aToDad;
      actualDiPaid  += aToDi;
    }

    // Balance: use actual for entered months, planned projection for future
    const dadBalance = hasEntry
      ? Math.max(0, DAD_TOTAL - actualDadPaid)
      : Math.max(0, DAD_TOTAL - plannedDadPaid);
    const diBalance = hasEntry
      ? Math.max(0, DI_TOTAL - actualDiPaid)
      : Math.max(0, DI_TOTAL - plannedDiPaid);

    const toDad = hasEntry ? aToDad : pToDad;
    const toDi  = hasEntry ? aToDi  : pToDi;

    const loanEMIs: LoanEMI[] = loans
      .filter(l => i >= l.start_month_index && i < l.start_month_index + l.tenure_months)
      .map(l => ({ loanId: l.id, loanName: l.name, emi: calcEMI(l.principal, l.annual_rate, l.tenure_months) }));
    const totalEMIs = loanEMIs.reduce((s, l) => s + l.emi, 0);

    const totalIncome = plannedSalary + otherIncome;
    const totalExpenses = rent + food + electricity + mobile + otherExpense;
    // For entered months use actual paid; for future months use planned debt
    const debtForNet = hasEntry ? actualDebtPaid : plannedDebt;
    const netAvailable = totalIncome - debtForNet - totalEMIs - totalExpenses;
    const suggestedEF = netAvailable > 0 ? Math.floor(netAvailable / 2) : 0;
    const suggestedSavings = netAvailable > 0 ? netAvailable - suggestedEF : 0;
    const unallocated = netAvailable - actualEF - actualSavings;

    result.push({
      monthIndex: i, monthName: MONTH_NAMES[i - 1],
      plannedSalary, plannedDebt, otherIncome, actualDebtPaid,
      rent, food, electricity, mobile, otherExpense,
      actualEF, actualSavings, totalIncome,
      toDad, toDi, dadBalance, diBalance,
      totalDebtBalance: dadBalance + diBalance,
      loanEMIs, totalEMIs, totalExpenses,
      netAvailable, suggestedEF, suggestedSavings, unallocated, hasEntry,
    });
  }
  return result;
}

export function fmt(n: number, compact = false): string {
  const abs = Math.abs(n);
  if (compact && abs >= 100000) return (n < 0 ? '-' : '') + '₹' + (abs / 100000).toFixed(1) + 'L';
  if (compact && abs >= 1000) return (n < 0 ? '-' : '') + '₹' + (abs / 1000).toFixed(0) + 'K';
  return (n < 0 ? '-' : '') + '₹' + abs.toLocaleString('en-IN');
}
