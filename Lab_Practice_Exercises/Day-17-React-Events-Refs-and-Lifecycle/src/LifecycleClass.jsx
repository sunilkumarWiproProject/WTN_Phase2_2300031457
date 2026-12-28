import { Component } from "react";

// Child that shows the three lifecycle methods
class Timer extends Component {
  state = { seconds: 0 };

  componentDidMount() {
    // Runs once after the first render
    this.props.log("Class: componentDidMount (timer started)");
    this.id = setInterval(() => this.setState((s) => ({ seconds: s.seconds + 1 })), 1000);
  }

  componentDidUpdate(prevProps, prevState) {
    // Runs after every update; compare with previous values to avoid noise
    if (prevState.seconds !== this.state.seconds && this.state.seconds % 5 === 0) {
      this.props.log(`Class: componentDidUpdate (seconds = ${this.state.seconds})`);
    }
  }

  componentWillUnmount() {
    // Runs just before removal: clean up
    clearInterval(this.id);
    this.props.log("Class: componentWillUnmount (timer cleared)");
  }

  render() {
    return <p>Class timer: {this.state.seconds}s</p>;
  }
}

// Exercise 3: class component lifecycle
export default class LifecycleClass extends Component {
  state = { show: true, logs: [] };

  log = (msg) => this.setState((s) => ({ logs: [...s.logs, msg] }));

  render() {
    return (
      <section>
        <h2>Exercise 3: Class lifecycle</h2>
        <button onClick={() => this.setState((s) => ({ show: !s.show }))}>
          {this.state.show ? "Unmount" : "Mount"} timer
        </button>
        {this.state.show && <Timer log={this.log} />}
        <div className="log">
          {this.state.logs.map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </div>
      </section>
    );
  }
}
