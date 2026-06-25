import { loginAction } from "./actions";

export default function LoginPage({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  return (
    <main className="min-h-screen bg-[#0d1116] px-4 py-10 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center">
        <section className="w-full rounded-2xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/30 backdrop-blur">
          <h1 className="text-3xl font-black tracking-tight">Bienvenido Jose</h1>
          <p className="mt-2 text-sm text-white/65">Ingresa con tu usuario y contraseña para continuar.</p>

          <form action={loginAction} className="mt-6 space-y-4">
            <input type="hidden" name="next" value={searchParams.next ?? "/"} />
            <div>
              <label className="mb-2 block text-sm font-semibold text-white/80" htmlFor="usuario">Usuario</label>
              <input
                id="usuario"
                name="usuario"
                className="w-full rounded-md border border-white/15 bg-[#121820] px-3 py-3 text-base text-white outline-none placeholder:text-white/35 focus:border-accent focus:ring-2 focus:ring-accent/20"
                autoComplete="username"
                placeholder="Usuario"
                spellCheck={false}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-white/80" htmlFor="clave">Contraseña</label>
              <input
                id="clave"
                name="clave"
                type="password"
                className="w-full rounded-md border border-white/15 bg-[#121820] px-3 py-3 text-base text-white outline-none placeholder:text-white/35 focus:border-accent focus:ring-2 focus:ring-accent/20"
                autoComplete="current-password"
                placeholder="Contraseña"
                spellCheck={false}
              />
            </div>
            {searchParams.error ? <p className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">Usuario o contraseña incorrectos.</p> : null}
            <button className="btn btn-primary w-full !h-12 text-base">Entrar</button>
          </form>
        </section>
      </div>
    </main>
  );
}
