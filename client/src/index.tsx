import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import IApi from './api';
import initApi from './api/api';
import { createSocketEventHandler } from './api/socket';
import App from './App';

import { ServiceProvider } from './contexts/services';
import { createSoundPlayer, SoundPlayer } from './sound/sound_player';

// initialize dependencies
const url = import.meta.env.VITE_API_URL ?? `${window.location.origin}/api`;
const eventHandler = createSocketEventHandler(url);
const api: IApi = initApi(eventHandler);
const sound: SoundPlayer = createSoundPlayer(
  () => (typeof AudioContext === 'undefined' ? null : new AudioContext()),
  window.localStorage,
);

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

root.render(
  <ServiceProvider getApi={() => api} getSound={() => sound}>
    <BrowserRouter basename="/">
      <App />
    </BrowserRouter>
  </ServiceProvider>
);
