export type UserRole = 'user' | 'hairdresser' | 'admin';

export interface UserProfile {
  id?: string;
  name: {
    firstname: string;
    lastname: string;
  };
  email: string;
  birthdate: string;
  phonenumber: string;
  role: UserRole;
  appointments: string[];
}
