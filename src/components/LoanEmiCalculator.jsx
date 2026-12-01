import { useEffect, useId, useMemo, useState } from 'react';
import {
  calculateEmi,
  DEFAULT_LOAN_INPUTS,
  formatCurrency,
  getCurrencySymbol,
  LOAN_LIMITS,
  parseNumericInput,
  validateLoanInputs,
} from '../utils/emiCalculator';
import './LoanEmiCalculator.css';

function convertTenureOnUnitChange(rawTenure, fromUnit, toUnit) {
  if (fromUnit === toUnit) {
    return rawTenure;
  }
  const numeric = parseNumericInput(rawTenure);
  if (numeric === null || !Number.isFinite(numeric) || numeric <= 0) {
    return rawTenure;
  }
  if (toUnit === 'months') {
    const months = Math.round(numeric * 12);
    return String(Math.min(LOAN_LIMITS.MAX_TENURE_MONTHS, Math.max(1, months)));
  }
  // months -> years: preserve exact quarter-year steps (e.g. 18 months -> 1.5 years)
  if (numeric % 3 === 0) {
    return String(numeric / 12);
  }
  return String(Math.max(1, Math.round(numeric / 12)));
}

export function LoanEmiCalculator({
  defaultAmount = DEFAULT_LOAN_INPUTS.amount,
  defaultRate = DEFAULT_LOAN_INPUTS.interestRate,
  defaultTenure = DEFAULT_LOAN_INPUTS.tenure,
  defaultTenureUnit = DEFAULT_LOAN_INPUTS.tenureUnit,
  currency = 'INR',
  locale = 'en-IN',
  onCalculate,
}) {
  const baseId = useId();
  const amountId = `${baseId}-amount`;
  const amountErrorId = `${baseId}-amount-error`;
  const rateId = `${baseId}-rate`;
  const rateErrorId = `${baseId}-rate-error`;
  const tenureId = `${baseId}-tenure`;
  const tenureErrorId = `${baseId}-tenure-error`;

  const [amount, setAmount] = useState(String(defaultAmount));
  const [interestRate, setInterestRate] = useState(String(defaultRate));
  const [tenure, setTenure] = useState(String(defaultTenure));
  const [tenureUnit, setTenureUnit] = useState(
    defaultTenureUnit === 'months' ? 'months' : 'years'
  );

  const currencySymbol = useMemo(
    () => getCurrencySymbol(currency, locale),
    [currency, locale]
  );

  const validation = useMemo(
    () =>
      validateLoanInputs({
        amount,
        interestRate,
        tenure,
        tenureUnit,
      }),
    [amount, interestRate, tenure, tenureUnit]
  );

  const result = useMemo(() => {
    if (!validation.isValid || !validation.parsed) {
      return null;
    }
    return calculateEmi(validation.parsed);
  }, [validation]);

  useEffect(() => {
    if (typeof onCalculate === 'function') {
      onCalculate({
        isValid: validation.isValid,
        errors: validation.errors,
        result,
      });
    }
  }, [validation, result, onCalculate]);

  const handleUnitChange = (nextUnit) => {
    if (nextUnit === tenureUnit) {
      return;
    }
    setTenure((prev) => convertTenureOnUnitChange(prev, tenureUnit, nextUnit));
    setTenureUnit(nextUnit);
  };

  const handleReset = () => {
    setAmount(String(defaultAmount));
    setInterestRate(String(defaultRate));
    setTenure(String(defaultTenure));
    setTenureUnit(defaultTenureUnit === 'months' ? 'months' : 'years');
  };

  const numericAmount = parseNumericInput(amount);
  const sliderAmount =
    numericAmount !== null && Number.isFinite(numericAmount)
      ? Math.min(
          LOAN_LIMITS.SLIDER_MAX_AMOUNT,
          Math.max(LOAN_LIMITS.SLIDER_MIN_AMOUNT, numericAmount)
        )
      : LOAN_LIMITS.SLIDER_MIN_AMOUNT;

  const numericRate = parseNumericInput(interestRate);
  const sliderRate =
    numericRate !== null && Number.isFinite(numericRate)
      ? Math.min(LOAN_LIMITS.SLIDER_MAX_RATE, Math.max(LOAN_LIMITS.MIN_RATE, numericRate))
      : 0;

  const maxTenureInUnit =
    tenureUnit === 'years'
      ? LOAN_LIMITS.MAX_TENURE_MONTHS / 12
      : LOAN_LIMITS.MAX_TENURE_MONTHS;

  const numericTenure = parseNumericInput(tenure);
  const sliderTenure =
    numericTenure !== null && Number.isFinite(numericTenure)
      ? Math.min(maxTenureInUnit, Math.max(1, numericTenure))
      : 1;

  const principalPercent =
    result && result.totalPayment > 0
      ? Math.round((result.principal / result.totalPayment) * 100)
      : 0;
  const interestPercent = result ? 100 - principalPercent : 0;

  return (
    <section className="emi-calc" aria-label="Loan EMI Calculator">
      <div className="emi-calc__card">
        <header className="emi-calc__header">
          <div>
            <h1 className="emi-calc__title">Loan EMI Calculator</h1>
            <p className="emi-calc__subtitle">
              Estimate your monthly installment and total interest payable
            </p>
          </div>
          <button
            type="button"
            className="emi-calc__reset-btn"
            onClick={handleReset}
          >
            Reset
          </button>
        </header>

        <div className="emi-calc__grid">
          <div className="emi-calc__inputs">
            {/* Loan Amount */}
            <div className="emi-calc__field">
              <div className="emi-calc__label-row">
                <label className="emi-calc__label" htmlFor={amountId}>
                  Loan Amount
                </label>
              </div>
              <div
                className={`emi-calc__input-wrap${
                  validation.errors.amount ? ' emi-calc__input-wrap--error' : ''
                }`}
              >
                <span className="emi-calc__affix" aria-hidden="true">
                  {currencySymbol}
                </span>
                <input
                  id={amountId}
                  type="text"
                  inputMode="decimal"
                  className="emi-calc__input"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 500000"
                  aria-invalid={Boolean(validation.errors.amount)}
                  aria-describedby={
                    validation.errors.amount ? amountErrorId : undefined
                  }
                />
              </div>
              <input
                type="range"
                aria-label="Loan Amount Slider"
                className="emi-calc__slider"
                min={LOAN_LIMITS.SLIDER_MIN_AMOUNT}
                max={LOAN_LIMITS.SLIDER_MAX_AMOUNT}
                step={5000}
                value={sliderAmount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <div className="emi-calc__range-labels">
                <span>{formatCurrency(LOAN_LIMITS.SLIDER_MIN_AMOUNT, currency, locale)}</span>
                <span>{formatCurrency(LOAN_LIMITS.SLIDER_MAX_AMOUNT, currency, locale)}</span>
              </div>
              {validation.errors.amount && (
                <p id={amountErrorId} className="emi-calc__error" role="alert">
                  {validation.errors.amount}
                </p>
              )}
            </div>

            {/* Interest Rate */}
            <div className="emi-calc__field">
              <div className="emi-calc__label-row">
                <label className="emi-calc__label" htmlFor={rateId}>
                  Annual Interest Rate
                </label>
              </div>
              <div
                className={`emi-calc__input-wrap${
                  validation.errors.interestRate
                    ? ' emi-calc__input-wrap--error'
                    : ''
                }`}
              >
                <input
                  id={rateId}
                  type="text"
                  inputMode="decimal"
                  className="emi-calc__input"
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  placeholder="e.g. 8.5"
                  aria-invalid={Boolean(validation.errors.interestRate)}
                  aria-describedby={
                    validation.errors.interestRate ? rateErrorId : undefined
                  }
                />
                <span
                  className="emi-calc__affix emi-calc__affix--suffix"
                  aria-hidden="true"
                >
                  % p.a.
                </span>
              </div>
              <input
                type="range"
                aria-label="Annual Interest Rate Slider"
                className="emi-calc__slider"
                min={LOAN_LIMITS.MIN_RATE}
                max={LOAN_LIMITS.SLIDER_MAX_RATE}
                step={0.1}
                value={sliderRate}
                onChange={(e) => setInterestRate(e.target.value)}
              />
              <div className="emi-calc__range-labels">
                <span>0%</span>
                <span>{LOAN_LIMITS.SLIDER_MAX_RATE}%</span>
              </div>
              {validation.errors.interestRate && (
                <p id={rateErrorId} className="emi-calc__error" role="alert">
                  {validation.errors.interestRate}
                </p>
              )}
            </div>

            {/* Tenure */}
            <div className="emi-calc__field">
              <div className="emi-calc__label-row">
                <label className="emi-calc__label" htmlFor={tenureId}>
                  Loan Tenure
                </label>
                <div
                  className="emi-calc__unit-toggle"
                  role="group"
                  aria-label="Tenure unit"
                >
                  <button
                    type="button"
                    className={`emi-calc__unit-btn${
                      tenureUnit === 'years' ? ' emi-calc__unit-btn--active' : ''
                    }`}
                    aria-pressed={tenureUnit === 'years'}
                    onClick={() => handleUnitChange('years')}
                  >
                    Years
                  </button>
                  <button
                    type="button"
                    className={`emi-calc__unit-btn${
                      tenureUnit === 'months' ? ' emi-calc__unit-btn--active' : ''
                    }`}
                    aria-pressed={tenureUnit === 'months'}
                    onClick={() => handleUnitChange('months')}
                  >
                    Months
                  </button>
                </div>
              </div>
              <div
                className={`emi-calc__input-wrap${
                  validation.errors.tenure ? ' emi-calc__input-wrap--error' : ''
                }`}
              >
                <input
                  id={tenureId}
                  type="text"
                  inputMode="decimal"
                  className="emi-calc__input"
                  value={tenure}
                  onChange={(e) => setTenure(e.target.value)}
                  placeholder={tenureUnit === 'years' ? 'e.g. 5' : 'e.g. 60'}
                  aria-invalid={Boolean(validation.errors.tenure)}
                  aria-describedby={
                    validation.errors.tenure ? tenureErrorId : undefined
                  }
                />
                <span
                  className="emi-calc__affix emi-calc__affix--suffix"
                  aria-hidden="true"
                >
                  {tenureUnit === 'years' ? 'Yrs' : 'Mos'}
                </span>
              </div>
              <input
                type="range"
                aria-label="Loan Tenure Slider"
                className="emi-calc__slider"
                min={1}
                max={maxTenureInUnit}
                step={1}
                value={sliderTenure}
                onChange={(e) => setTenure(e.target.value)}
              />
              <div className="emi-calc__range-labels">
                <span>1 {tenureUnit === 'years' ? 'Yr' : 'Mo'}</span>
                <span>
                  {maxTenureInUnit} {tenureUnit === 'years' ? 'Yrs' : 'Mos'}
                </span>
              </div>
              {validation.errors.tenure && (
                <p id={tenureErrorId} className="emi-calc__error" role="alert">
                  {validation.errors.tenure}
                </p>
              )}
            </div>
          </div>

          {/* Results Summary */}
          <div
            className={`emi-calc__results${
              result ? '' : ' emi-calc__results--invalid'
            }`}
            aria-live="polite"
          >
            <div className="emi-calc__primary-metric">
              <span className="emi-calc__metric-label">Monthly EMI</span>
              <strong
                className="emi-calc__primary-value"
                data-testid="monthly-emi"
              >
                {result ? formatCurrency(result.monthlyEmi, currency, locale) : '—'}
              </strong>
            </div>

            <div className="emi-calc__breakdown">
              <div className="emi-calc__row">
                <span className="emi-calc__row-label">
                  <span
                    className="emi-calc__dot emi-calc__dot--principal"
                    aria-hidden="true"
                  />
                  Principal Amount
                </span>
                <span className="emi-calc__row-value" data-testid="principal-amount">
                  {result ? formatCurrency(result.principal, currency, locale) : '—'}
                </span>
              </div>

              <div className="emi-calc__row">
                <span className="emi-calc__row-label">
                  <span
                    className="emi-calc__dot emi-calc__dot--interest"
                    aria-hidden="true"
                  />
                  Total Interest
                </span>
                <span className="emi-calc__row-value" data-testid="total-interest">
                  {result
                    ? formatCurrency(result.totalInterest, currency, locale)
                    : '—'}
                </span>
              </div>

              <div className="emi-calc__row emi-calc__row--total">
                <span className="emi-calc__row-label">Total Payable</span>
                <span className="emi-calc__row-value" data-testid="total-payment">
                  {result
                    ? formatCurrency(result.totalPayment, currency, locale)
                    : '—'}
                </span>
              </div>
            </div>

            {result ? (
              <div className="emi-calc__bar-section">
                <div
                  className="emi-calc__bar"
                  role="img"
                  aria-label={`Principal ${principalPercent}% and Interest ${interestPercent}%`}
                >
                  <div
                    className="emi-calc__bar-principal"
                    style={{ width: `${principalPercent}%` }}
                  />
                  <div
                    className="emi-calc__bar-interest"
                    style={{ width: `${interestPercent}%` }}
                  />
                </div>
                <div className="emi-calc__bar-caption">
                  <span>Principal {principalPercent}%</span>
                  <span>Interest {interestPercent}%</span>
                </div>
              </div>
            ) : (
              <p className="emi-calc__status-note">
                Fix the highlighted input errors to view your EMI breakdown.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default LoanEmiCalculator;
