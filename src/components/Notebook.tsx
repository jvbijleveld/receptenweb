import type { ReactNode } from 'react';

interface NotebookProps {
  children: ReactNode;
  /** Rechterpagina op brede schermen; op smalle schermen loopt deze onder de eerste door. */
  right?: ReactNode;
}

export function Notebook({ children, right }: NotebookProps) {
  const isSpread = right !== undefined;

  return (
    <main className={`notebook ${isSpread ? 'notebook-spread' : 'notebook-single'}`}>
      <div className="notebook-page">{children}</div>
      {isSpread && <div className="notebook-page">{right}</div>}
      <span className="notebook-binding" aria-hidden="true" />
    </main>
  );
}
