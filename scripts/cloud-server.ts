import { createServer, type Server } from "node:http";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

/** A stand-in for Supabase with the real `accounts.sql`: every call runs as `anon`, like the public key does. */
export async function cloudServer(port: number): Promise<{ server: Server; db: PGlite }> {
  const db = await PGlite.create({ extensions: { pgcrypto } });
  // Supabase lets anon use every new function and table, so the file has to take that back itself.
  await db.exec(`create role anon; create role authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
    create schema extensions; grant usage on schema extensions, public to anon;`);
  const sql = readFileSync(new URL("../supabase/accounts.sql", import.meta.url), "utf8");
  await db.exec(sql);
  await db.exec(sql);
  const server = createServer((request, response) => {
    const head = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "content-type": "application/json" };
    if (request.method === "OPTIONS") return void response.writeHead(204, head).end();
    let text = "";
    request.on("data", (chunk) => (text += chunk));
    request.on("end", async () => {
      const name = request.url?.split("/").pop() ?? "";
      const body = Object.entries(JSON.parse(text || "{}") as Record<string, unknown>);
      try {
        const args = body.map(([key, value], i) => `${key} => $${i + 1}${key === "p_data" ? "::jsonb" : "::text"}`).join(", ");
        const rows = await db.transaction(async (tx) => {
          await tx.exec("set local role anon");
          return tx.query<{ answer: unknown }>(`select public.${name.replace(/\W/g, "")}(${args}) as answer`, body.map(([key, value]) => (key === "p_data" && value !== null ? JSON.stringify(value) : value)));
        });
        response.writeHead(200, head).end(JSON.stringify(rows.rows[0].answer));
      } catch (error) {
        response.writeHead(403, head).end(JSON.stringify({ message: String(error) }));
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  return { server, db };
}

if (process.argv[2] === "serve") await cloudServer(Number(process.argv[3] ?? 4300));
