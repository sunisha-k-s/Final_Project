import React from 'react';

const Button = ({
  children,
  onClick,
  type = 'button',
  className = '',
  variant = 'primary',
  disabled = false,
}) => {
  const variantClass = variant === 'secondary' ? 'secondary-btn' : 'primary-btn';

  return (
    <button
      type={type}
      onClick={onClick}
      className={`${variantClass} ${className}`.trim()}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

export default Button;
