/** Todo erro que chega ao visitante fica registrado, sem o texto do erro (pode ter dado de pessoa). */
export async function onRequestError(e: unknown, _: unknown, c: { routePath: string; routeType: string }) {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || (e as Error)?.message === 'Invalid Server Actions request.') return;   // formulário vindo de outro site: já barrado
  const { registraErro } = await import('./lib/erro'); await registraErro(String((e as { digest?: string })?.digest ?? '-'), c.routePath, (e as Error)?.name);
}
