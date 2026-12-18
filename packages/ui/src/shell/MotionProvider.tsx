import React from 'react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';

export const MotionProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <MotionConfig reducedMotion="user">
    <LazyMotion features={domAnimation} strict>
      {children}
    </LazyMotion>
  </MotionConfig>
);
