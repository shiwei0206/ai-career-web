export function fail(msg, status = 400) {
  return Response.json({ ok: false, msg }, { status });
}

export async function readBody(request) {
  const body = await request.json().catch(() => null);
  return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
}
