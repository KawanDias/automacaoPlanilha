interface AppsScriptResponse {
  ok: boolean;
  message?: string;
  [key: string]: unknown;
}

function isAppsScriptResponse(value: unknown): value is AppsScriptResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "ok" in value &&
    typeof value.ok === "boolean" &&
    (!("message" in value) || typeof value.message === "string")
  );
}

export async function POST(request: Request) {
  const scriptUrl =
    process.env.GSCRIPT_URL?.trim() ||
    process.env.NEXT_PUBLIC_GSCRIPT_URL?.trim();

  if (!scriptUrl) {
    return Response.json(
      { ok: false, message: "A URL do Google Apps Script não está configurada." },
      { status: 500 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { ok: false, message: "O corpo da confirmação não contém JSON válido." },
      { status: 400 },
    );
  }

  let upstreamResponse: Response;
  let responseBody: string;
  try {
    upstreamResponse = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    responseBody = await upstreamResponse.text();
  } catch (error) {
    console.error("Falha ao encaminhar RSVP ao Google Apps Script:", error);
    return Response.json(
      {
        ok: false,
        message: "Não foi possível conectar ao Google Apps Script.",
      },
      { status: 502 },
    );
  }

  let result: unknown;
  try {
    result = JSON.parse(responseBody);
  } catch {
    return Response.json(
      {
        ok: false,
        message:
          "O Google Apps Script retornou uma resposta inválida. Confira a implantação do Web App.",
      },
      { status: 502 },
    );
  }

  if (!isAppsScriptResponse(result)) {
    return Response.json(
      {
        ok: false,
        message: "A resposta do Google Apps Script está em formato inesperado.",
      },
      { status: 502 },
    );
  }

  return Response.json(result, {
    status: upstreamResponse.ok ? 200 : upstreamResponse.status,
  });
}
