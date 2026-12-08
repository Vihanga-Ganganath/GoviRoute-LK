import { useState } from "react";
export function useAction() {
  const [message, setMessage] = useState("");
  async function run(action, success, done) {
    try {
      await action();
      setMessage(success);
      done?.();
    } catch (error) {
      setMessage(error.message);
    }
  }
  return [message, run];
}
