import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Datos invalidos", details: error.flatten() }, { status: 400 });
  }
  return NextResponse.json({ error: "Error interno" }, { status: 500 });
}
