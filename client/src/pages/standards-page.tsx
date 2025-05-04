import { useEffect } from 'react';
import { useLocation } from 'wouter';

export default function StandardsPage() {
  const [location, setLocation] = useLocation();
  
  useEffect(() => {
    // Redirect to temp-standards-page
    setLocation('/tmp-standards');
  }, [setLocation]);
  
  return null;
}
