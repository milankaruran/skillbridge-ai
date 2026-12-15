import React from 'react';
import { Navigate } from 'react-router-dom';
import { getHomePathForRole, useAuth } from '../context/AuthContext';
import { Role } from '../types';

export const ProtectedRoute: React.FC<{
  allowedRoles?: Role[];
  children: React.ReactNode;
}> = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] dark:bg-[#090D16]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#0D9488] border-t-transparent" />
          <p className="text-sm font-medium text-slate-500">Loading SkillBridge AI...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth?mode=login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return <>{children}</>;
};
