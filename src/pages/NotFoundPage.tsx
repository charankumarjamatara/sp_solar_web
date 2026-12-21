import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/useAuth';
import { ROLE_CONFIGS } from '../theme/tokens';

export const NotFoundPage: React.FC = () => {
  const { isAuthenticated, role } = useAuth();
  const isAdmin = isAuthenticated && role === 'admin';
  const returnRoute = isAdmin ? ROLE_CONFIGS.admin.baseRoute : '/login';

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center p-6 text-center">
      <h1 className="text-3xl font-bold text-[#172033] tracking-tight">404 - Page Not Found</h1>
      <p className="text-sm text-[#667085] max-w-md mt-2 mb-6">
        This page does not exist or has been moved.
      </p>
      <Link to={returnRoute}>
        <Button variant="primary" icon={<Home className="w-4 h-4" />}>
          {isAdmin ? 'Back to Dashboard' : 'Back to Login'}
        </Button>
      </Link>
    </div>
  );
};
