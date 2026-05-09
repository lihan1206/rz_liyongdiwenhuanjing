import type { LoginResponse, LoginUser, OverviewResponse, ReadingCreateResponse, Settings } from "./types";

const TOKEN_KEY = "cold-chain-token";

const jsonHeaders = {
  "Content-Type": "application/json",
};

function getToken() {
  if (typeof window === "undefined") {
    return "";
  }
  return window.localStorage.getItem(TOKEN_KEY) ?? "";
}

export function setToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  window.localStorage.removeItem(TOKEN_KEY);
}

async function requestJson<T>(input: RequestInfo | URL, init?: RequestInit, ignoreAuth = false): Promise<T> {
  const token = ignoreAuth ? "" : getToken();
  const headers = new Headers(init?.headers);
  if (!ignoreAuth && token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(input, {
    cache: "no-store",
    ...init,
    headers,
  });

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json") ? await response.json() : null;

  if (!response.ok) {
    const message = payload?.detail ?? payload?.message ?? "请求失败，请稍后重试";
    throw new Error(message);
  }

  if (payload === null) {
    throw new Error("接口返回内容异常，请检查后端服务是否正常");
  }

  return payload as T;
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  return requestJson<LoginResponse>(
    "/api/auth/login",
    {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ username, password }),
    },
    true,
  );
}

export async function fetchMe(): Promise<LoginUser> {
  return requestJson<LoginUser>("/api/auth/me");
}

export async function fetchOverview(): Promise<OverviewResponse> {
  return requestJson<OverviewResponse>("/api/overview");
}

export async function createSample(): Promise<ReadingCreateResponse> {
  return requestJson<ReadingCreateResponse>("/api/readings/sample", {
    method: "POST",
    headers: jsonHeaders,
  });
}

export async function saveSettings(settings: Settings): Promise<Settings> {
  return requestJson<Settings>("/api/settings", {
    method: "PUT",
    headers: jsonHeaders,
    body: JSON.stringify(settings),
  });
}

export async function deleteReading(readingId: number): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/readings/${readingId}`, {
    method: "DELETE",
  });
}

export async function deleteAlarm(alarmId: number): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/alarms/${alarmId}`, {
    method: "DELETE",
  });
}

export async function resolveAlarm(alarmId: number): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/alarms/${alarmId}/resolve`, {
    method: "POST",
  });
}
