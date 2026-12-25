import { useEffect, useRef, useState } from "react";

/** How long a changed number keeps its colour. */
const SHOWN_MS = 5000;

/** A number that turns green when it goes up and red when it goes down, with the difference beside it, for a few seconds. */
export function Shift({ value }: { value: number }) {
  const settled = useRef(value);
  const [by, setBy] = useState(0);
  useEffect(() => {
    const off = value - settled.current;
    setBy(off);
    if (off === 0) return;
    const timer = window.setTimeout(() => { settled.current = value; setBy(0); }, SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [value]);
  return <span className={by > 0 ? "shift is-up" : by < 0 ? "shift is-down" : "shift"}>{value}{by !== 0 ? <small>{by > 0 ? `+${by}` : by}</small> : null}</span>;
}
