export type AuthContext = {
  userId: string;
  role: "USER" | "ADMIN";
  jti: string;
  expiresAt: Date;
};
