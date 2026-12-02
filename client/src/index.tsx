import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import IApi from './api';
import initApi from './api/api';
import { createSocketEventHandler } from './api/socket';
import App from './App';

import { ServiceProvider } from './contexts/services';

// initialize dependencies
const url = import.meta.env.VITE_API_URL ?? `${window.location.origin}/api`;
const eventHandler = createSocketEventHandler(url);
const api: IApi = initApi(eventHandler);

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

root.render(
    <ServiceProvider getApi={() => api}>
        <BrowserRouter basename="/">
            <App />
        </BrowserRouter>
    </ServiceProvider>
);
