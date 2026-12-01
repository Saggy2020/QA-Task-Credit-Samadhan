import { createRoot } from 'react-dom/client';
import { LoanEmiCalculator } from './components/LoanEmiCalculator';
import componentStyles from './components/LoanEmiCalculator.css?inline';

export class LoanEmiCalculatorElement extends HTMLElement {
  static get observedAttributes() {
    return [
      'default-amount',
      'default-rate',
      'default-tenure',
      'default-tenure-unit',
      'currency',
      'locale',
    ];
  }

  constructor() {
    super();
    this._root = null;
    this._mountPoint = null;
  }

  connectedCallback() {
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: 'open' });
      const styleEl = document.createElement('style');
      styleEl.textContent = componentStyles;
      this._mountPoint = document.createElement('div');
      shadow.append(styleEl, this._mountPoint);
    }

    if (!this._root && this._mountPoint) {
      this._root = createRoot(this._mountPoint);
    }

    this._render();
  }

  attributeChangedCallback() {
    this._render();
  }

  disconnectedCallback() {
    if (this._root) {
      this._root.unmount();
      this._root = null;
    }
  }

  _render() {
    if (!this._root) {
      return;
    }

    const props = {
      defaultAmount: this.getAttribute('default-amount') ?? undefined,
      defaultRate: this.getAttribute('default-rate') ?? undefined,
      defaultTenure: this.getAttribute('default-tenure') ?? undefined,
      defaultTenureUnit: this.getAttribute('default-tenure-unit') ?? undefined,
      currency: this.getAttribute('currency') ?? undefined,
      locale: this.getAttribute('locale') ?? undefined,
      onCalculate: (detail) => {
        this.dispatchEvent(
          new CustomEvent('emi-change', {
            detail,
            bubbles: true,
            composed: true,
          })
        );
      },
    };

    this._root.render(<LoanEmiCalculator {...props} />);
  }
}

export function defineLoanEmiCalculator(tagName = 'loan-emi-calculator') {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, LoanEmiCalculatorElement);
  }
}
