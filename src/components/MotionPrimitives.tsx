import React from 'react';

interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  delay?: number;
  y?: number;
}

export const Reveal: React.FC<RevealProps> = ({ children, className = '', ...rest }) => (
  <div className={className} {...rest}>
    {children}
  </div>
);

export const StaggerGrid: React.FC<React.HTMLAttributes<HTMLDivElement> & { stagger?: number }> = ({
  children,
  className = '',
  ...rest
}) => (
  <div className={className} {...rest}>
    {children}
  </div>
);

export const StaggerItem: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...rest
}) => (
  <div className={className} {...rest}>
    {children}
  </div>
);
