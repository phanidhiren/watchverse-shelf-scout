import { useEffect, useReducer, useRef } from "react";

/** Minimal stateful logic base used by the WATCHVERSE screens. */
export class DCLogic {
  props: Record<string, unknown>;
  state: Record<string, any> = {};
  __rerender?: () => void;
  constructor(props?: Record<string, unknown>) {
    this.props = props ?? {};
  }
  setState(update: Record<string, any> | ((s: Record<string, any>) => Record<string, any>)) {
    const next = typeof update === "function" ? update(this.state) : update;
    this.state = { ...this.state, ...next };
    this.__rerender?.();
  }
  componentDidMount?(): void;
  componentWillUnmount?(): void;
  renderVals(): Record<string, any> {
    return {};
  }
}

export function useDC<T extends DCLogic>(
  Cls: new (p?: Record<string, unknown>) => T,
  props?: Record<string, unknown>,
) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  const ref = useRef<T | null>(null);
  if (!ref.current) ref.current = new Cls(props ?? {});
  // Live data (entries, profile…) is passed in as props on every render.
  if (props) ref.current.props = props;
  ref.current.__rerender = force;
  useEffect(() => {
    const inst = ref.current!;
    inst.componentDidMount?.();
    return () => inst.componentWillUnmount?.();
  }, []);
  return ref.current.renderVals();
}

/** Parse an inline CSS string ("a: b; c: d") into a React style object. */
export function cssStr(css?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!css) return out;
  for (const decl of css.split(/;(?![^(]*\))/)) {
    const i = decl.indexOf(":");
    if (i < 0) continue;
    const k = decl.slice(0, i).trim();
    const v = decl.slice(i + 1).trim();
    if (!k) continue;
    const key = k.startsWith("--") ? k : k.replace(/^-webkit-/, "Webkit-").replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    out[key] = v;
  }
  return out;
}
