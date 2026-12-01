import { Navigate } from 'react-router-dom';
import { useAuthWallet } from '../../context/AuthWalletContext';

export default function ProtectedRoute({ children }) {
  const { user } = useAuthWallet();

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return children;
}