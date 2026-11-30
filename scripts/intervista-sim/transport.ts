const origin = "https://intervista-sim.invalid";
const userId = "35e1d844-af8b-42f0-a6a7-bf45d4056f62";
type Row = Record<string, unknown>;
type Handler = (request: Request) => Response | Promise<Response>;

export const LOCAL_ENV = {
  SUPABASE_URL: origin,
  SUPABASE_PUBLISHABLE_KEYS: '{"default":"sb_publishable_simulator"}',
  SUPABASE_SECRET_KEYS: '{"default":"sb_secret_simulator"}',
  AI_MODE: "falas",
  INTERVISTA_VETEM_EN: "true",
};

export function database(job: Row, profile: Row) {
  const tables: Record<string, Row[]> = {
    punet: [job],
    profili_detajet: [{ ...profile, user_id: userId }],
    cvs: [],
    cv_ai_thirrjet: [],
    intervistat: [],
    intervista_kthesat: [],
    gatishmeria: [],
    perdorimi_ai: [],
  };
  return {
    tables,
    async fetch(request: Request): Promise<Response> {
      const url = new URL(request.url);
      if (url.pathname === "/auth/v1/user") {
        return Response.json({
          id: userId,
          aud: "authenticated",
          app_metadata: {},
          user_metadata: {},
        });
      }
      if (url.pathname === "/rest/v1/rpc/lloji_im") {
        return Response.json("kerkues");
      }
      const table = tables[url.pathname.split("/").at(-1) ?? ""];
      if (!table || !url.pathname.startsWith("/rest/v1/")) {
        return Response.json({ message: "Unsupported local route" }, {
          status: 501,
        });
      }

      let rows = table.filter((row) =>
        [...url.searchParams].every(([field, filter]) => {
          if (["select", "order", "limit"].includes(field)) return true;
          if (field === "or") {
            // The three OR queries in the turn and report handlers (leases and prior readiness).
            if (filter.startsWith("(perpunim_nga.is.null,perpunim_nga.lt.")) {
              return row.perpunim_nga == null ||
                String(row.perpunim_nga) < filter.split('"')[1];
            }
            if (
              filter.startsWith(
                "(gjendja.eq.mbaroi,and(gjendja.eq.po_vleresohet,perpunim_nga.lt.",
              )
            ) {
              return row.gjendja === "mbaroi" ||
                (row.gjendja === "po_vleresohet" &&
                  String(row.perpunim_nga) < filter.split('"')[1]);
            }
            if (
              filter.startsWith("(intervista_id.is.null,intervista_id.neq.")
            ) {
              return row.intervista_id == null ||
                row.intervista_id !== filter.split(".neq.")[1].slice(0, -1);
            }
            throw new Error("Unsupported local OR filter");
          }
          if (filter === "is.null") return row[field] == null;
          if (filter === "not.is.null") return row[field] != null;
          if (filter.startsWith("eq.")) {
            return String(row[field]) === filter.slice(3);
          }
          if (filter.startsWith("gte.")) {
            return row[field] != null && String(row[field]) >= filter.slice(4);
          }
          throw new Error("Unsupported local filter");
        })
      );
      if (request.method === "HEAD") {
        return new Response(null, {
          headers: { "Content-Range": `*/${rows.length}` },
        });
      }
      const order = url.searchParams.get("order");
      if (order) {
        const [field, direction] = order.split(".");
        rows.sort((a, b) => {
          const left = a[field];
          const right = b[field];
          const delta = typeof left === "number" && typeof right === "number"
            ? left - right
            : String(left).localeCompare(String(right));
          return direction === "desc" ? -delta : delta;
        });
      }
      const limit = url.searchParams.get("limit");
      if (limit !== null) rows = rows.slice(0, Number(limit));
      if (request.method === "POST") {
        const initial = url.pathname.endsWith("/intervistat")
          ? { gjendja: "aktive", raporti: null }
          : {};
        rows = [{
          id: crypto.randomUUID(),
          krijuar_me: new Date().toISOString(),
          ...initial,
          ...await request.json(),
        }];
        table.push(...rows);
      } else if (request.method === "PATCH") {
        const patch = await request.json();
        rows.forEach((row) => Object.assign(row, patch));
      } else if (request.method === "DELETE") {
        for (const row of rows) table.splice(table.indexOf(row), 1);
      } else if (request.method !== "GET") {
        return new Response(null, { status: 405 });
      }
      if (request.method !== "GET" && !url.searchParams.has("select")) {
        return new Response(null, { status: 204 });
      }
      const selected = url.searchParams.get("select")?.split(",").map((
        column,
      ) => column.trim());
      const data = selected && !selected.includes("*")
        ? rows.map((row) =>
          Object.fromEntries(
            selected.map((column) => [column, row[column] ?? null]),
          )
        )
        : rows;
      if (request.headers.get("accept")?.includes("vnd.pgrst.object")) {
        if (data.length !== 1) {
          return Response.json({ code: "PGRST116" }, { status: 406 });
        }
        return Response.json(data[0]);
      }
      return Response.json(data);
    },
  };
}

let handlersPromise: Promise<Handler[]> | undefined;
export function loadHandlers(): Promise<Handler[]> {
  // Capture the registrations in-process. The actual HTTP handlers run without a listener.
  return handlersPromise ??= (async () => {
    const serve = Deno.serve;
    const handlers: Handler[] = [];
    Deno.serve =
      ((handler: Handler) => handlers.push(handler)) as unknown as typeof serve;
    try {
      await import("../../supabase/functions/intervista-nis/index.ts");
      await import("../../supabase/functions/intervista-kthesa/index.ts");
      await import("../../supabase/functions/intervista-raporti/index.ts");
      if (handlers.length !== 3) {
        throw new Error("Expected three interview handlers");
      }
      return handlers;
    } finally {
      Deno.serve = serve;
    }
  })();
}

export function invoke(handler: Handler, body: Row) {
  return handler(
    new Request(origin, {
      method: "POST",
      headers: {
        authorization: "Bearer simulator-session",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    }),
  );
}
