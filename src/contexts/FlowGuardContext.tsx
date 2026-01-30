import React, { createContext, useContext, useState, useEffect } from 'react';

type FlowType = 'none' | 'rfp' | 'payment';

interface FlowGuardContextType {
  currentFlow: FlowType;
  enterFlow: (flowType: FlowType) => void;
  exitFlow: () => void;
  isFlowActive: boolean;
}

const FlowGuardContext = createContext<FlowGuardContextType | undefined>(undefined);

export const useFlowGuard = () => {
  const context = useContext(FlowGuardContext);
  if (context === undefined) {
    throw new Error('useFlowGuard must be used within a FlowGuardProvider');
  }
  return context;
};

interface FlowGuardProviderProps {
  children: React.ReactNode;
}

export const FlowGuardProvider = ({ children }: FlowGuardProviderProps) => {
  const [currentFlow, setCurrentFlow] = useState<FlowType>(() => {
    // Always start with 'none' to prevent stale suspensions
    localStorage.removeItem('flowGuard'); // Clear any stale flow state
    return 'none';
  });

  // Sync flow state to localStorage for cross-tab consistency
  useEffect(() => {
    if (currentFlow === 'none') {
      localStorage.removeItem('flowGuard');
    } else {
      localStorage.setItem('flowGuard', currentFlow);
    }

    // Listen for storage changes from other tabs
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'flowGuard') {
        const newFlow = (e.newValue as FlowType) || 'none';
        setCurrentFlow(newFlow);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [currentFlow]);

  const enterFlow = (flowType: FlowType) => {
    console.log('🛡️ FlowGuard: Entering flow:', flowType);
    setCurrentFlow(flowType);
  };

  const exitFlow = () => {
    console.log('🛡️ FlowGuard: Exiting flow');
    setCurrentFlow('none');
  };

  const value = {
    currentFlow,
    enterFlow,
    exitFlow,
    isFlowActive: currentFlow !== 'none',
  };

  return (
    <FlowGuardContext.Provider value={value}>
      {children}
    </FlowGuardContext.Provider>
  );
};