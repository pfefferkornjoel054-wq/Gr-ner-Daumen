// Knopf, der erst beim zweiten Tippen ausführt
import { tr } from '../i18n.js';
import { useConfirm } from './useConfirm.js';

export function ConfirmButton({ text, ask = 'Wirklich?', ms = 4000, action, class: cls = 'alt small' }) {
  const [asking, onTap] = useConfirm(action, ms);
  return <button class={cls} style={{ borderColor: asking ? '#c92a2a' : '' }} onClick={onTap} {...tr(asking ? ask : text)} />;
}
