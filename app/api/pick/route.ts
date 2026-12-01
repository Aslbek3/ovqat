import { parsePickRequest, pickDish } from "@/lib/pick";

export async function POST(request: Request) {
  const req = parsePickRequest(await request.json().catch(() => null));
  return Response.json(await pickDish(req));
}
