import { CSSProperties, ReactNode } from 'react';
import styles from './NotebookPaper.module.css';

type NotebookPaperProps = {
  children?: ReactNode;
  className?: string;
  /** Distance between ruled lines, in px. */
  lineGap?: number;
  /** Distance from the left edge to the red margin line, in px. */
  margin?: number;
  /** `lines` rules horizontal lines only; `plain` keeps just the margin. */
  ruling?: 'lines' | 'plain';
};

/** The Conjugation Race theme's ruled notebook sheet. */
const NotebookPaper = ({ children, className, lineGap = 36, margin = 72, ruling = 'lines' }: NotebookPaperProps) => {
  const style = { '--line-gap': `${lineGap}px`, '--margin': `${margin}px` } as CSSProperties;
  const classes = [styles.paper, ruling === 'lines' ? styles.lines : '', className ?? ''].filter(Boolean).join(' ');

  return (
    <div className={classes} style={style}>
      {children}
    </div>
  );
};

export default NotebookPaper;
