"use client";

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: "ADMIN" | "STUDENT";
  status: "ACTIVE" | "BLOCKED" | "DEACTIVATED";
}

let cachedUser: User | null | undefined = undefined;

export async function fetchMe(): Promise<User | null> {
  try {
    const res = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
    if (!res.ok) {
      cachedUser = null;
      return null;
    }
    const data = await res.json();
    cachedUser = data.user;
    return data.user;
  } catch {
    cachedUser = null;
    return null;
  }
}

export function getCachedUser(): User | null {
  return cachedUser ?? null;
}

export function setCachedUser(u: User | null) {
  cachedUser = u;
}

export async function login(
  email: string,
  password: string,
  role: User["role"],
): Promise<User> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, role }),
    credentials: "include",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Login failed");
  cachedUser = data.user;
  return data.user;
}

export async function logout() {
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  cachedUser = null;
}

export async function register(
  email: string,
  password: string,
  firstName: string,
  lastName: string,
  role: User["role"] = "STUDENT",
) {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, firstName, lastName, role }),
    credentials: "include",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Registration failed");
  if (role === "STUDENT") cachedUser = data.user;
  return data.user;
}

export async function changePassword(currentPassword: string, newPassword: string) {
  const res = await fetch("/api/auth/change-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ currentPassword, newPassword }),
    credentials: "include",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed");
  return data;
}

export async function updateProfile(firstName: string, lastName: string) {
  const res = await fetch("/api/auth/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ firstName, lastName }),
    credentials: "include",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to update profile");
  cachedUser = data.user;
  return data.user;
}
