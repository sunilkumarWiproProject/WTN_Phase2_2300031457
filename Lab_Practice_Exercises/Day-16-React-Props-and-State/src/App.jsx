import StudentCard from "./components/StudentCard.jsx";
import Counter from "./components/Counter.jsx";
import MarksCalculator from "./components/MarksCalculator.jsx";
import StudentSearch from "./components/StudentSearch.jsx";

export default function App() {
  return (
    <div className="container">
      <h1>React Props and State</h1>

      <section>
        <h2>Exercise 1: StudentCard (props)</h2>
        <div className="row">
          <StudentCard id={101} name="Anita Rao" department="CSE" marks={88} />
          <StudentCard id={102} name="Ravi Kumar" department="ECE" marks={72} />
        </div>
      </section>

      <section>
        <h2>Exercise 2: Counter (useState)</h2>
        <Counter />
      </section>

      <section>
        <h2>Exercise 3: Marks Calculator</h2>
        <MarksCalculator />
      </section>

      <section>
        <h2>Exercise 4: Student Search</h2>
        <StudentSearch />
      </section>
    </div>
  );
}
