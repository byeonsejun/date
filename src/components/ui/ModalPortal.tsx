import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

export default function ModalPortal({ children }: { children: ReactNode }) {
  const node = document.getElementById('portal');
  if (!node) return null;

  return createPortal(children, node);
}
