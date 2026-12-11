import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Api, createApi } from './api/api';
import { createSocketRequestClient } from './api/socket';
import App from './App';

import { ServiceProvider } from './contexts/services';
import { createSoundPlayer, SoundPlayer } from './sound/sound_player';

// initialize dependencies
const url = import.meta.env.VITE_API_URL ?? `${window.location.origin}/api`;
const api: Api = createApi(createSocketRequestClient(url));
const sound: SoundPlayer = createSoundPlayer(
  () => (typeof AudioContext === 'undefined' ? null : new AudioContext()),
  window.localStorage,
);

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

root.render(
  <ServiceProvider api={api} sound={sound}>
    <BrowserRouter basename="/">
      <App />
    </BrowserRouter>
  </ServiceProvider>
);
