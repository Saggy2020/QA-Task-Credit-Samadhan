import { LoanEmiCalculator } from './components/LoanEmiCalculator';
import './App.css';

export default function App() {
  return (
    <main className="app-shell">
      <LoanEmiCalculator />
      <footer className="app-footer">
        Available as both a React component (<code>&lt;LoanEmiCalculator /&gt;</code>) and a
        standard Web Component (<code>&lt;loan-emi-calculator&gt;</code>).
      </footer>
    </main>
  );
}
