import { MouseEventHandler } from 'react';
import { ReactElement, ReactNode, CSSProperties } from 'react';
import { Link } from 'react-router-dom';

import styles from './Button.module.css';

type ButtonProps = {
  className?: string;
  id?: string;
  style?: CSSProperties;
  icon?: ReactElement;
  text: string;
  /** Shown after the text and hidden from screen readers, e.g. a key hint like ↵. */
  trailing?: ReactNode;
  /** Submits the surrounding form instead of being a plain button. */
  submit?: boolean;
  onClick?: MouseEventHandler<HTMLElement>;
  link?: string;
  tooltip?: string;
  /** `purple` is the primary action; `yellow` a secondary fill; `white`/`purple-outline` an outline; `clear` a quiet text button. */
  type?: 'yellow' | 'purple' | 'white' | 'purple-outline' | 'clear';
  disabled?: boolean;
  stopPropogation?: boolean;
  align?: 'left' | 'center' | 'right';
  /** Adds the logo's yellow triangle, which turns on hover. Keep it for the one hero call to action. */
  accent?: boolean;
};

const ALIGN_CLASS = { left: styles.alignLeft, center: styles.alignCenter, right: styles.alignRight } as const;

const Button = ({ className = '', id = '', style = {}, icon, text, trailing, submit = false, onClick, link, tooltip, disabled = false, type = 'clear', stopPropogation = false, align = 'left', accent = false }: ButtonProps) => {
  const buttonClass = [
    styles.button,
    styles[type],
    accent ? styles.accented : '',
    disabled ? styles.disabled : '',
    styles[className] ?? '',
    ALIGN_CLASS[align],
  ].filter(Boolean).join(' ');

  const content = (
    <>
      {icon}
      <span>{text}</span>
      {trailing && <span aria-hidden="true">{trailing}</span>}
      {accent && <span className={styles.triangle} aria-hidden="true" />}
    </>
  );

  return link ? (
    <Link
      className={buttonClass}
      id={styles[id]}
      to={link}
      style={style}
      onClick={e => {
        if (stopPropogation) {
          e.stopPropagation();
        }
      }}
      title={tooltip}
    >
      {content}
    </Link>
  )
  : (
    <button
      type={submit ? 'submit' : 'button'}
      className={buttonClass}
      id={styles[id]}
      style={style}
      disabled={disabled}
      onClick={e => {
        if (stopPropogation) {
          e.stopPropagation();
        }

        if (!disabled && onClick) {
          onClick(e);
        }
      }}
      title={tooltip}
    >
      {content}
    </button>
  );
};

export default Button;
