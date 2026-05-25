import React from 'react';
import { CSSTransition, SwitchTransition } from 'react-transition-group';

type Props = {
  trigger?: any;
  className?: string;
  timeout?: number;
  children: React.ReactNode;
};

const AnimatedRegion: React.FC<Props> = ({ trigger, className, timeout = 260, children }) => {
  return (
    <SwitchTransition mode="out-in">
      <CSSTransition
        key={String(trigger ?? 'static')}
        classNames="region-transition"
        timeout={timeout}
        unmountOnExit
        appear
      >
        <div className={className}>
          {children}
        </div>
      </CSSTransition>
    </SwitchTransition>
  );
};

export default AnimatedRegion;
