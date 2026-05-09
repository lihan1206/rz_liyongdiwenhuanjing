export interface Settings {
  id: number;
  target_temperature: number;
  safety_margin: number;
  alarm_high_temperature: number;
  alarm_low_temperature: number;
  low_pressure_threshold: number;
  compressor_cycle_minutes: number;
  updated_at: string;
}

export interface Reading {
  id: number;
  created_at: string;
  cabinet_temperature: number;
  ambient_temperature: number;
  core_temperature: number;
  pressure_kpa: number;
  cooling_on: boolean;
  control_state: string;
  note: string;
}

export interface Alarm {
  id: number;
  created_at: string;
  category: string;
  level: string;
  message: string;
  resolved: boolean;
  resolved_at: string | null;
}

export interface OverviewResponse {
  settings: Settings;
  latest_reading: Reading | null;
  recent_readings: Reading[];
  active_alarms: Alarm[];
  recent_alarms: Alarm[];
  statistics: Record<string, string | number | null>;
  control_hint: string;
}

export interface ReadingCreateResponse {
  reading: Reading;
  active_alarms: Alarm[];
}

export interface LoginUser {
  id: number;
  username: string;
  full_name: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: LoginUser;
}
