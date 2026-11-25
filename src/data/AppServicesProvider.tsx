import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { createServices, type Services } from './provider';
import { ServicesProvider } from './services-context';

export function AppServicesProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [services] = useState<Services>(() => createServices(db));
  return <ServicesProvider services={services}>{children}</ServicesProvider>;
}
