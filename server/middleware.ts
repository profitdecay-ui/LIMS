import { Request, Response, NextFunction } from 'express';

// Authentication middleware
export function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: 'Unauthorized' });
}

// Public access middleware - no authentication required
export function allowPublicAccess(req: Request, res: Response, next: NextFunction) {
  return next();
}

// Admin role check middleware
export function isAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated() && req.user?.role === 'admin') {
    return next();
  }
  res.status(403).json({ message: 'Forbidden: Admin privileges required' });
}

// Analyst role check middleware
export function isAnalyst(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated() && 
      (req.user?.role === 'analyst' || req.user?.role === 'admin')) {
    return next();
  }
  res.status(403).json({ message: 'Forbidden: Analyst privileges required' });
}

// Researcher role check middleware
export function isResearcher(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated() && 
      (req.user?.role === 'researcher' || req.user?.role === 'admin')) {
    return next();
  }
  res.status(403).json({ message: 'Forbidden: Researcher privileges required' });
}

// Team leader role check middleware
export function isTeamLeader(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated() && 
      (req.user?.role === 'team_leader' || req.user?.role === 'admin')) {
    return next();
  }
  res.status(403).json({ message: 'Forbidden: Team leader privileges required' });
}