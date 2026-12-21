// Zweimal tippen zum Bestätigen: Der erste Tipp fragt nach, der zweite (innerhalb von ms) führt aus.
import { useEffect, useRef, useState } from 'preact/hooks';

export function useConfirm(action, ms) {
  const [asking, setAsking] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  function onTap() {
    clearTimeout(timer.current);
    setAsking(!asking);
    if (asking) action();
    else timer.current = setTimeout(() => setAsking(false), ms);
  }
  return [asking, onTap];
}
