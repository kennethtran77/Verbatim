import { ReactNode } from 'react';
import Logo from '../Logo/Logo';
import MuteToggle from '../MuteToggle/MuteToggle';
import styles from './TopBar.module.css';

type TopBarProps = {
  center?: ReactNode;
  right?: ReactNode;
};

const TopBar = ({ center, right }: TopBarProps) => {
  return (
    <header className={styles.topBar}>
      <Logo size="tiny" />
      <div className={styles.center}>{center}</div>
      <div className={styles.right}>
        {right}
        <MuteToggle />
      </div>
    </header>
  );
};

export default TopBar;
