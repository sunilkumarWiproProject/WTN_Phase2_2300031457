import React, { useEffect } from "react";

// Exercise 1: Higher Order Component.
// Takes a component and returns a new component that logs its lifecycle and props.
export default function withLogger(WrappedComponent) {
  const name = WrappedComponent.displayName || WrappedComponent.name || "Component";

  function WithLogger(props) {
    useEffect(() => {
      console.log(`[${name}] mounted`);
      return () => console.log(`[${name}] unmounted`);
    }, []);

    console.log(`[${name}] rendered with props:`, props);
    return <WrappedComponent {...props} />;
  }

  WithLogger.displayName = `withLogger(${name})`;
  return WithLogger;
}
