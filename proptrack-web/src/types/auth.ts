/**
 * Class-level abilities per resource, keyed by policy method name, as the
 * API's policies decide them (ADR 0003). Read them through
 * `useResourcePermissions`, never by checking roles.
 */
export type Abilities = Partial<Record<string, Partial<Record<string, boolean>>>>

export interface User {
  id: number
  name: string
  email: string
  roles: string[]
  abilities: Abilities
}

export interface AuthResponse {
  data: {
    token: string
    user: User
  }
  message: string
}

export interface UserResponse {
  data: User
  message: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
  role: 'owner' | 'agent' | 'tenant'
}

export interface LoginPayload {
  email: string
  password: string
}

export interface UpdateProfilePayload {
  name: string
  email: string
  password?: string
  password_confirmation?: string
}
