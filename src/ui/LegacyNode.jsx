// Setzt ein Element ein, das ein altes Skript gebaut hat
import { useEffect, useRef } from 'preact/hooks';

export function LegacyNode({ make }) {
  const box = useRef(null);
  useEffect(() => {
    const node = make();
    if (node) box.current.append(node);
  }, []);
  return <div ref={box} />;
}
