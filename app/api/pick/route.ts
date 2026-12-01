import { pickDish } from "@/lib/pick";
import { parsePickRequest } from "@/lib/pick-core";

export async function POST(request: Request) {
  const req = parsePickRequest(await request.json().catch(() => null));
  return Response.json(await pickDish(req));
}
