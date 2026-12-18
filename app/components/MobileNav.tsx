import { useRef } from 'react';

import { Icons } from './Icons';
import { LogoMark } from './LogoMark';
import { SidebarNav } from './SidebarNav';
import type { NavGroup } from '../lib/navigation';

// Phone/tablet-portrait navigation (below md): a hamburger that opens the same grouped list in a native
// modal <dialog>. The browser provides the focus trap, Esc to close, inert background and focus return.
export function MobileNav({ groups }: { groups: NavGroup[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        onClick={() => dialogRef.current?.showModal()}
        className="flex size-10 items-center justify-center rounded-xl text-foreground-muted outline-hidden transition-colors hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-focus-ring md:hidden"
      >
        <Icons.Menu />
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Menu"
        // A click on the backdrop targets the <dialog> element itself; clicks inside land on a child.
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            close();
          }
        }}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-surface p-0 text-foreground shadow-xl backdrop:bg-overlay/50 md:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between p-3">
            <span className="flex items-center gap-3">
              <LogoMark />
              <span className="text-xl font-bold tracking-tight">PostShare</span>
            </span>
            <button
              type="button"
              aria-label="Close menu"
              onClick={close}
              className="flex size-10 items-center justify-center rounded-xl text-foreground-subtle outline-hidden hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Icons.Close />
            </button>
          </div>
          <SidebarNav groups={groups} onNavigate={close} />
        </div>
      </dialog>
    </>
  );
}
