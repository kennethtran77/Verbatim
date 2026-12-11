import { createContext, ReactNode, useContext } from "react";
import { Api } from "../api/api";
import { SoundPlayer } from "../sound/sound_player";

/** The app's services, built once at startup in index.tsx. */
export interface Services {
  api: Api;
  sound: SoundPlayer;
}

const ServiceContext = createContext<Services>({} as Services);

export const useServices = () => useContext(ServiceContext);

export const ServiceProvider = ({ api, sound, children }: Services & { children?: ReactNode }) => (
  <ServiceContext.Provider value={{ api, sound }}>
    {children}
  </ServiceContext.Provider>
);
