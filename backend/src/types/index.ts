export interface Alert {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  location: string;
  latitude?: number;
  longitude?: number;
  active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CreateAlertDTO {
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  location: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateAlertDTO extends Partial<CreateAlertDTO> {
  active?: boolean;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}
