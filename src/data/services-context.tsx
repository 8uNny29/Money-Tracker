import type { PropsWithChildren } from 'react';
import { createContext, useContext } from 'react';
import type { Services } from './provider';

const ServicesContext = createContext<Services | null>(null);

export function ServicesProvider({ children, services }: PropsWithChildren<{ services: Services }>) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) {
    throw new Error('useServices harus dipakai di dalam ServicesProvider.');
  }
  return services;
}
