import { useSyncExternalStore } from 'react';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';

import { useServices } from '../../contexts/services';
import styles from './MuteToggle.module.css';

/** Turns game sounds on or off; the choice is remembered on this device. */
const MuteToggle = () => {
  const sound = useServices().getSound();
  const muted = useSyncExternalStore(sound.subscribe, sound.isMuted);

  return (
    <button
      type="button"
      className={styles.toggle}
      onClick={() => sound.setMuted(!muted)}
      aria-pressed={muted}
      aria-label="Mute sounds"
      title={muted ? 'Sounds off' : 'Sounds on'}
    >
      {muted ? <VolumeOffIcon /> : <VolumeUpIcon />}
    </button>
  );
};

export default MuteToggle;
