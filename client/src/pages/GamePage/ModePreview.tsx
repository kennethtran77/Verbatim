import { GameMode } from '@verbatim/shared/game';
import ConjugationRacePreview from './ConjugationRaceGame/ConjugationRacePreview/ConjugationRacePreview';

/** A static glimpse of a game mode's theme, for mode cards and the create page. Add a case per mode. */
const ModePreview = ({ mode }: { mode: GameMode }) => {
  switch (mode) {
    case 'conjugation-race':
      return <ConjugationRacePreview />;
    default:
      return null;
  }
};

export default ModePreview;
