export const LOAN_LIMITS = {
  MIN_AMOUNT: 1,
  MAX_AMOUNT: 100_000_000, // 10 Crore
  SLIDER_MIN_AMOUNT: 10_000,
  SLIDER_MAX_AMOUNT: 10_000_000, // 1 Crore slider cap; manual input allows up to MAX_AMOUNT
  MIN_RATE: 0,
  MAX_RATE: 50,
  SLIDER_MAX_RATE: 30,
  MIN_TENURE_MONTHS: 1,
  MAX_TENURE_MONTHS: 360, // 30 years
};

export const DEFAULT_LOAN_INPUTS = {
  amount: '500000',
  interestRate: '8.5',
  tenure: '5',
  tenureUnit: 'years',
};

/**
 * Parses a raw string or number input into a finite number, or null if empty.
 * Returns NaN for non-numeric strings so callers can distinguish empty vs invalid.
 */
export function parseNumericInput(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : Number.NaN;
  }
  if (typeof value !== 'string') {
    return Number.NaN;
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Validates raw loan calculator inputs and converts tenure into whole months.
 */
export function validateLoanInputs({ amount, interestRate, tenure, tenureUnit = 'years' }) {
  const errors = {};

  const parsedAmount = parseNumericInput(amount);
  if (parsedAmount === null) {
    errors.amount = 'Loan amount is required.';
  } else if (Number.isNaN(parsedAmount)) {
    errors.amount = 'Enter a valid numeric loan amount.';
  } else if (parsedAmount <= 0) {
    errors.amount = 'Loan amount must be greater than 0.';
  } else if (parsedAmount > LOAN_LIMITS.MAX_AMOUNT) {
    errors.amount = 'Loan amount cannot exceed 10,00,00,000.';
  }

  const parsedRate = parseNumericInput(interestRate);
  if (parsedRate === null) {
    errors.interestRate = 'Interest rate is required.';
  } else if (Number.isNaN(parsedRate)) {
    errors.interestRate = 'Enter a valid numeric interest rate.';
  } else if (parsedRate < LOAN_LIMITS.MIN_RATE) {
    errors.interestRate = 'Interest rate cannot be negative.';
  } else if (parsedRate > LOAN_LIMITS.MAX_RATE) {
    errors.interestRate = `Interest rate cannot exceed ${LOAN_LIMITS.MAX_RATE}% p.a.`;
  }

  const parsedTenure = parseNumericInput(tenure);
  let tenureMonths = null;

  if (parsedTenure === null) {
    errors.tenure = 'Tenure is required.';
  } else if (Number.isNaN(parsedTenure)) {
    errors.tenure = 'Enter a valid numeric tenure.';
  } else if (parsedTenure <= 0) {
    errors.tenure = 'Tenure must be greater than 0.';
  } else {
    const rawMonths = tenureUnit === 'years' ? parsedTenure * 12 : parsedTenure;
    const roundedMonths = Math.round(rawMonths);

    if (Math.abs(rawMonths - roundedMonths) > 1e-6) {
      errors.tenure =
        tenureUnit === 'years'
          ? 'Tenure must equal a whole number of months (e.g., 1 or 1.5 years).'
          : 'Tenure in months must be a whole number.';
    } else if (roundedMonths < LOAN_LIMITS.MIN_TENURE_MONTHS) {
      errors.tenure = 'Tenure must be at least 1 month.';
    } else if (roundedMonths > LOAN_LIMITS.MAX_TENURE_MONTHS) {
      errors.tenure = 'Tenure cannot exceed 30 years (360 months).';
    } else {
      tenureMonths = roundedMonths;
    }
  }

  const isValid = Object.keys(errors).length === 0;

  return {
    isValid,
    errors,
    parsed: isValid
      ? {
          principal: parsedAmount,
          annualRate: parsedRate,
          tenureMonths,
        }
      : null,
  };
}

/**
 * Calculates Monthly EMI, Total Interest, and Total Payment.
 * Formula: EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 * Handles 0% interest rate explicitly as P / n to avoid 0 / 0 division.
 */
export function calculateEmi({ principal, annualRate, tenureMonths }) {
  if (
    !Number.isFinite(principal) ||
    !Number.isFinite(annualRate) ||
    !Number.isFinite(tenureMonths) ||
    principal <= 0 ||
    annualRate < 0 ||
    tenureMonths < 1
  ) {
    throw new RangeError('Invalid arguments provided to calculateEmi.');
  }

  const monthlyRate = annualRate / 12 / 100;

  if (monthlyRate === 0) {
    const monthlyEmi = principal / tenureMonths;
    return {
      monthlyEmi,
      totalInterest: 0,
      totalPayment: principal,
      principal,
      tenureMonths,
    };
  }

  const growthFactor = Math.pow(1 + monthlyRate, tenureMonths);
  const monthlyEmi = (principal * monthlyRate * growthFactor) / (growthFactor - 1);
  const totalPayment = monthlyEmi * tenureMonths;
  const totalInterest = Math.max(0, totalPayment - principal);

  return {
    monthlyEmi,
    totalInterest,
    totalPayment,
    principal,
    tenureMonths,
  };
}

/**
 * Formats a number as localized currency with 2 decimal places.
 */
export function formatCurrency(value, currency = 'INR', locale = 'en-IN') {
  if (!Number.isFinite(value)) {
    return '—';
  }
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  }
}

export function getCurrencySymbol(currency = 'INR', locale = 'en-IN') {
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    }).formatToParts(0);
    return parts.find((part) => part.type === 'currency')?.value ?? '₹';
  } catch {
    return '$';
  }
}
