// Shared domain models and DTOs
export type Role = 'admin' | 'manager' | 'user';

export interface UserDTO {
  id: number;
  email: string;
  role: Role;
  created_at: string;
}

export interface TaskDTO {
  id: number;
  title: string;
  description: string | null;
  status: 'pending' | 'in_progress' | 'done';
  owner_id: number;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse { token: string; }
