import { Context, createContext, FunctionComponent, ReactNode, useContext } from "react";
import IApi from "../api";
import { SoundPlayer } from "../sound/sound_player";

export interface ServiceContextProps {
  getApi: () => IApi;
  getSound: () => SoundPlayer;
  children?: ReactNode
}

const ServiceContext: Context<ServiceContextProps> = createContext<ServiceContextProps>({} as ServiceContextProps);

export const useServices = () => useContext(ServiceContext);

export const ServiceProvider: FunctionComponent<ServiceContextProps> = ({
  getApi,
  getSound,
  children
}) => {
  return (
    <ServiceContext.Provider value={{ getApi, getSound }}>
      {children}
    </ServiceContext.Provider>
  )
}