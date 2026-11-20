// A user as the backend sends it (auth responses and GET /auth/me).
export interface User {
  _id: string;
  user_name: string;
  user_email: string;
  user_avatar: string;
  user_phone: string;
}
