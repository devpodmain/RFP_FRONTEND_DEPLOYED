import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useFlowGuard } from '@/contexts/FlowGuardContext';
import SessionBanner from './SessionBanner';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { isAuthenticated, isLoading } = useAuth();
  const flowGuard = useFlowGuard();

  if (isLoading) {
    // Don't show loading spinner if in an active flow to avoid disruption
    const loadingContent = flowGuard.isFlowActive ? (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    ) : (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
    
    return loadingContent;
  }

  if (!isAuthenticated) {
    if (flowGuard.isFlowActive) {
      return (
        <>
          <SessionBanner />
          {children}
        </>
      );
    }
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;