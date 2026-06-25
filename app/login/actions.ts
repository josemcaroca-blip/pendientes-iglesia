"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE, AUTH_PASSWORD, AUTH_USERNAME } from "@/lib/auth";

export async function loginAction(formData: FormData) {
  const username = String(formData.get("usuario") ?? "").trim();
  const password = String(formData.get("clave") ?? "").trim();
  const nextPath = String(formData.get("next") ?? "/");

  if (username !== AUTH_USERNAME || password !== AUTH_PASSWORD) {
    redirect("/login?error=1");
  }

  cookies().set(AUTH_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/"
  });

  redirect(nextPath.startsWith("/") ? nextPath : "/");
}
