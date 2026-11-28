import { PhoneFrame } from './ui/PhoneFrame';
import { demoTruck, owner } from './data/seed';

export default function App() {
  return (
    <div className="app">
      <header className="app__header">
        <h1>Sauda</h1>
        <p>Finds a truck its next load by phoning brokers for the owner, in Hindi.</p>
      </header>

      <main className="phones">
        <PhoneFrame title={`Driver · ${demoTruck.driver}`} subtitle={demoTruck.number}>
          <p className="placeholder">Driver screen</p>
        </PhoneFrame>
        <PhoneFrame title={`Owner · ${owner.name}`} subtitle={`${owner.trucks.length} trucks`}>
          <p className="placeholder">Owner screen</p>
        </PhoneFrame>
      </main>

      <footer className="app__footer">
        Demo mode · all names, companies and prices are fictional
      </footer>
    </div>
  );
}
