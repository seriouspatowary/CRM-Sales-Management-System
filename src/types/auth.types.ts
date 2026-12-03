export interface AuthUser {
  sub: string;
  roles: string[];
  permissions: string[];
  familyId: string;
  jti: string;
  tokenType: "access";
}

export interface AccessTokenInput {
  userId: string;
  roles: string[];
  permissions: string[];
  familyId: string;
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  roles: string[];
  permissions: string[];
}

export interface LoginResult {
  user: AuthenticatedUser;
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}