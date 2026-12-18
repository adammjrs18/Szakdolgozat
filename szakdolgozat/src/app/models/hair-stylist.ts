export interface HairStylist {
  id?: string;
  name: {
    firstname: string;
    lastname: string;
  };
  email: string;
  role: 'hairdresser';
  specialty?: string;
  bio?: string;
  appointments: string[];
}
