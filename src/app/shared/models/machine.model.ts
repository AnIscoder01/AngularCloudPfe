import { User } from './user.model';

export interface Machine {
  id: string;
  name: string;
  description: string;
  owner?: User;
  sshUser?: string;
  sshPassword?: string;
}
