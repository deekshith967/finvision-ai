import { seedTransactions } from "@/actions/seed";

// Development-only helper that fills a hard-coded account with sample data.
// It writes to the database, so it must never be reachable in production.
export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not Found", { status: 404 });
  }

  const result = await seedTransactions();
  return Response.json(result);
}
