import { useContext } from 'react';
import { TeamContext } from './team-context';
import type { TeamContextType } from './team-context';

export const useTeam = (): TeamContextType => {
  const context = useContext(TeamContext);
  if (!context) {
    throw new Error('useTeam must be used within a TeamProvider');
  }
  return context;
};
