// Local fallback type declaration for editor environments that can't resolve
// the installed `@types/react-transition-group`. If the real `@types` package
// is present this file will be ignored by the compiler, but it prevents the
// editor from showing 'Could not find declaration file' errors.

declare module 'react-transition-group' {
  import * as React from 'react';

  export type TransitionStatus = 'entering' | 'entered' | 'exiting' | 'exited' | 'unmounted';

  export interface CSSTransitionProps {
    in?: boolean;
    classNames?: string | { enter?: string; enterActive?: string; exit?: string; exitActive?: string };
    timeout?: number | { enter?: number; exit?: number };
    unmountOnExit?: boolean;
    appear?: boolean;
    children?: React.ReactNode;
    onEnter?: () => void;
    onExited?: () => void;
  }

  export const CSSTransition: React.ComponentType<CSSTransitionProps>;
  export const Transition: any;
  export const SwitchTransition: React.ComponentType<any>;
  export const TransitionGroup: any;

  export default {} as any;
}
