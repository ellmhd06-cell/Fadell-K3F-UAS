import React from 'react';
import { BackofficeShell } from './components/backoffice/BackofficeShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginGateway } from './components/LoginGateway';
import { MobilePWAShell } from './components/mobile/MobilePWAShell';
import { OfflineIndicator } from './components/OfflineIndicator';
import { HRMProvider, useHRM } from './context/HRMContext';

const AppRouter: React.FC = () => {
  const { appMode, backofficeSession, essEmployee } = useHRM();

  if (essEmployee) {
    return <MobilePWAShell />;
  }

  if (appMode === 'backoffice' && backofficeSession.isAuthenticated) {
    return <BackofficeShell />;
  }

  return <LoginGateway />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <HRMProvider>
        <AppRouter />
        <OfflineIndicator />
      </HRMProvider>
    </ErrorBoundary>
  );
}
