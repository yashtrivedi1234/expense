export const DAD_BASE_TOTAL = 59190;
export const MOBILE_RECHARGE_BORROWED_FROM_DAD = 3999;
export const MOBILE_RECHARGE_BORROW_MONTH_INDEX = 2; // Dec-26, borrowed on Dec 15
export const DAD_TOTAL = DAD_BASE_TOTAL + MOBILE_RECHARGE_BORROWED_FROM_DAD;
export const ELECTRICITY_RATE_PER_UNIT = 8;
export const DEFERRED_RENT_ELECTRICITY_MONTH_INDEX = 2; // Nov-26 due moved to Dec 10
export const DI_TOTAL = 155026;
export const MONTHS = 30;
// 75% of monthly salary goes toward debt repayment (ceiling, not floor)
export const DEBT_RATIO = 0.75;
// Rent and food are paid in the month before they apply.
export const EST_RENT = 1950;
export const EST_FOOD = 3000;
export const DEFERRED_RENT_ESTIMATE = EST_RENT;
// Minimum we always keep after debt+basics for misc/EF/savings
export const MIN_BUFFER = 2000;

export const MONTH_NAMES = [
  'Nov-26','Dec-26','Jan-27','Feb-27','Mar-27','Apr-27',
  'May-27','Jun-27','Jul-27','Aug-27','Sep-27','Oct-27',
  'Nov-27','Dec-27','Jan-28','Feb-28','Mar-28','Apr-28',
  'May-28','Jun-28','Jul-28','Aug-28','Sep-28','Oct-28',
  'Nov-28','Dec-28','Jan-29','Feb-29','Mar-29','Apr-29',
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
  rent: number; // paid this month for the following month
  deferred_rent: number | null;
  food: number; // paid this month for the following month
  electricity: number; // paid with rent in this cash month
  electricity_units: number | null;
  deferred_electricity: number;
  deferred_electricity_units: number | null;
  mobile: number; // cash-funded recharge; Dad-funded recharge is tracked as Dad debt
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
  fixed_emi?: number | null;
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
  dadTotal: number;
  salaryMonthName: string | null;
  expenseMonthName: string;
  plannedSalary: number;
  plannedDebt: number;
  otherIncome: number;
  actualDebtPaid: number;
  rent: number;
  deferredRent: number;
  food: number;
  electricity: number;
  electricityUnits: number | null;
  deferredElectricity: number;
  deferredElectricityUnits: number | null;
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
  suggestedDebt: number;
  suggestedMisc: number;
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

/**
 * Split `amount` 50/50 between Dad and Di using clean integer math.
 * Dad gets floor(half), Di gets the remainder.
 * If one person can't absorb their share (remaining debt too small),
 * the overflow goes to the other person.
 *
 * Examples:
 *   splitDebt(11, big, big) → {5, 6}   (not 6+6=12 ❌)
 *   splitDebt(12, 3, big)   → {3, 9}   (dad capped at 3, rest to di)
 *   splitDebt(100, 0, big)  → {0, 100} (dad cleared, all to di)
 */
export function splitDebt(amount: number, dadRem: number, diRem: number): { toDad: number; toDi: number } {
  const payable = Math.min(amount, dadRem + diRem);
  if (payable <= 0) return { toDad: 0, toDi: 0 };

  // Dad gets floor half, Di gets exact remainder — no float rounding errors
  let toDad = Math.min(Math.floor(payable / 2), dadRem);
  let toDi   = Math.min(payable - toDad, diRem);

  // If Di couldn't absorb their share, give shortfall to Dad
  const shortfall = payable - toDad - toDi;
  if (shortfall > 0) toDad = Math.min(toDad + shortfall, dadRem);

  return { toDad, toDi };
}

export function calcEMI(principal: number, annualRate: number, tenureMonths: number): number {
  if (annualRate === 0) return Math.round(principal / tenureMonths);
  const r = annualRate / 12 / 100;
  return Math.round(
    (principal * r * Math.pow(1 + r, tenureMonths)) /
    (Math.pow(1 + r, tenureMonths) - 1)
  );
}

export function computeAllMonths(
  tiers: SalaryTier[],
  entries: Partial<MonthEntry>[],
  loans: Loan[]
): ComputedMonth[] {
  const entryMap = new Map(entries.map(e => [e.month_index!, e]));
  const result: ComputedMonth[] = [];

  // actualDad/DiPaid = running total of REAL payments (from monthly entries)
  // projDad/DiPaid   = projection from last actual state + planned future payments
  //                    Syncs to actual after each entered month so projections
  //                    always start from real data, not hypothetical planned data.
  let actualDadPaid = 0;
  let actualDiPaid  = 0;
  let projDadPaid   = 0;
  let projDiPaid    = 0;

  for (let i = 1; i <= MONTHS; i++) {
    const entry = entryMap.get(i);
    const hasEntry = !!entry;
    const dadTotal = DAD_BASE_TOTAL + (i >= MOBILE_RECHARGE_BORROW_MONTH_INDEX ? MOBILE_RECHARGE_BORROWED_FROM_DAD : 0);
    // Salary earned in one month arrives on the 15th of the following month.
    const salaryMonthIndex = i - 1;
    const plannedSalary = salaryForMonth(salaryMonthIndex, tiers);

    const loanEMIs: LoanEMI[] = loans
      .filter(l => i >= l.start_month_index && i < l.start_month_index + l.tenure_months)
      .map(l => ({ loanId: l.id, loanName: l.name, emi: l.fixed_emi ?? calcEMI(l.principal, l.annual_rate, l.tenure_months) }));
    const totalEMIs = loanEMIs.reduce((s, l) => s + l.emi, 0);

    // Rent and food paid this month cover the following calendar month.
    // December also carries the Nov 26 rent payment that moves to Dec 10.
    // Planned debt is capped to leave MIN_BUFFER after these basics and EMIs.
    const projRemaining  = Math.max(0, dadTotal - projDadPaid) + Math.max(0, DI_TOTAL - projDiPaid);
    const debtCeiling    = Math.floor(plannedSalary * DEBT_RATIO);
    const deferredRentEstimate = i === DEFERRED_RENT_ELECTRICITY_MONTH_INDEX ? DEFERRED_RENT_ESTIMATE : 0;
    const affordableDebt = Math.max(0, plannedSalary - EST_RENT - EST_FOOD - deferredRentEstimate - totalEMIs - MIN_BUFFER);
    const plannedDebt    = Math.min(projRemaining, Math.min(debtCeiling, affordableDebt));

    // Pre-compute projected split (used for future months and suggested allocation)
    const pDadRem = Math.max(0, dadTotal - projDadPaid);
    const pDiRem  = Math.max(0, DI_TOTAL  - projDiPaid);
    const { toDad: projToDad, toDi: projToDi } = splitDebt(plannedDebt, pDadRem, pDiRem);

    const otherIncome    = entry?.other_income    ?? 0;
    const actualDebtPaid = entry?.actual_debt_paid ?? 0;
    const rent           = entry?.rent             ?? 0;
    const deferredRent   = entry?.deferred_rent    ?? deferredRentEstimate;
    const food           = entry?.food             ?? 0;
    const electricity    = entry?.electricity      ?? 0;
    const electricityUnits = entry?.electricity_units ?? null;
    const deferredElectricity = entry?.deferred_electricity ?? 0;
    const deferredElectricityUnits = entry?.deferred_electricity_units ?? null;
    const mobile         = entry?.mobile           ?? 0;
    const otherExpense   = entry?.other_expense    ?? 0;
    const actualEF       = entry?.actual_ef        ?? 0;
    const actualSavings  = entry?.actual_savings   ?? 0;

    let toDad: number;
    let toDi: number;

    if (hasEntry) {
      // Use what was actually paid this month
      const aDadRem = Math.max(0, dadTotal - actualDadPaid);
      const aDiRem  = Math.max(0, DI_TOTAL  - actualDiPaid);
      const split   = splitDebt(actualDebtPaid, aDadRem, aDiRem);
      toDad = split.toDad;
      toDi  = split.toDi;
      actualDadPaid += toDad;
      actualDiPaid  += toDi;
      // KEY FIX: sync projection to actual so future months project from real state
      projDadPaid = actualDadPaid;
      projDiPaid  = actualDiPaid;
    } else {
      toDad = projToDad;
      toDi  = projToDi;
      projDadPaid += projToDad;
      projDiPaid  += projToDi;
    }

    // Entered months: show balance after actual payment (what remains now)
    // Projected months: show balance at START of month (before projected payment) so month 1 shows full debt
    const dadBase    = hasEntry ? actualDadPaid : projDadPaid - projToDad;
    const diBase     = hasEntry ? actualDiPaid  : projDiPaid  - projToDi;
    const dadBalance = Math.max(0, dadTotal - dadBase);
    const diBalance  = Math.max(0, DI_TOTAL  - diBase);

    const totalIncome    = plannedSalary + otherIncome;
    // Expenses are grouped by cash month; rent and food cover the following month.
    const totalExpenses  = rent + (hasEntry ? deferredRent : 0) + food + electricity +
      (hasEntry ? deferredElectricity : 0) + mobile + otherExpense;
    // Net = salary − debt − EMIs − expenses (+ estimated rent/food for projected months)
    const debtForNet     = hasEntry ? actualDebtPaid : plannedDebt;
    const estBasics      = hasEntry ? 0 : EST_RENT + EST_FOOD + deferredRentEstimate;
    const netAvailable   = totalIncome - debtForNet - totalEMIs - totalExpenses - estBasics;
    // plannedDebt is already sustainable — same value used for suggestions
    const suggestedDebt = plannedDebt;

    // After all deductions: suggestions split the remaining amount
    const afterFixed = Math.max(0, netAvailable);

    // Split: 40% misc buffer, 30% EF, 30% savings
    const suggestedMisc    = afterFixed > 0 ? Math.floor(afterFixed * 0.40) : 0;
    const suggestedEF      = afterFixed > 0 ? Math.floor(afterFixed * 0.30) : 0;
    const suggestedSavings = afterFixed > 0 ? afterFixed - suggestedMisc - suggestedEF : 0;
    const unallocated      = netAvailable - actualEF - actualSavings;

    result.push({
      monthIndex: i, monthName: MONTH_NAMES[i - 1], dadTotal,
      salaryMonthName: salaryMonthIndex > 0 ? MONTH_NAMES[salaryMonthIndex - 1] : null,
      expenseMonthName: MONTH_NAMES[i] ?? 'next month',
      plannedSalary, plannedDebt, otherIncome, actualDebtPaid,
      rent, deferredRent, food, electricity, electricityUnits,
      deferredElectricity, deferredElectricityUnits, mobile, otherExpense,
      actualEF, actualSavings, totalIncome,
      toDad, toDi, dadBalance, diBalance,
      totalDebtBalance: dadBalance + diBalance,
      loanEMIs, totalEMIs, totalExpenses,
      netAvailable, suggestedDebt, suggestedMisc, suggestedEF, suggestedSavings, unallocated, hasEntry,
    });
  }
  return result;
}

/**
 * Format a rupee amount.
 * compact=true: ≥1L → "₹1.6L", ≥1K → "₹59K" (floor, never inflates)
 */
export function fmt(n: number, compact = false): string {
  const sign = n < 0 ? '-' : '';
  const abs  = Math.abs(Math.round(n)); // round to nearest rupee first
  if (compact && abs >= 100000) {
    const l = abs / 100000;
    // Show one decimal only if it adds info (e.g. 1.6L not 2.0L)
    return sign + '₹' + (l % 1 === 0 ? l.toFixed(0) : l.toFixed(1)) + 'L';
  }
  if (compact && abs >= 1000) {
    // Floor so ₹12,500 shows as ₹12K not ₹13K
    return sign + '₹' + Math.floor(abs / 1000) + 'K';
  }
  return sign + '₹' + abs.toLocaleString('en-IN');
}
