export interface ILogin {
  email: string;
  password: string;
  role?: string;
}

export interface ILoginResponse {
  token: string;
  user: {
    email: string;
    name?: string;
    role: string;
    cartId: number;
  };
  expiration: string;
}

export interface IUserSession {
  email: string;
  name?: string;
  token: string;
  role: string;
}
