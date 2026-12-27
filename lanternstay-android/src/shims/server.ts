import { readCookie, removeCookie, writeCookie } from "./cookies";

export class NextRequest {
  method: string; nextUrl: URL; headers: Headers; cookies = { get: readCookie };
  private body: string;
  constructor(url: URL, init: RequestInit = {}) {
    this.method = init.method ?? "GET"; this.nextUrl = url; this.headers = new Headers(init.headers); this.body = String(init.body ?? "");
  }
  async json() { return JSON.parse(this.body); }
}
export class NextResponse extends Response {
  static json(data: unknown, init?: ResponseInit) { return new NextResponse(JSON.stringify(data), { ...init, headers: { "Content-Type": "application/json" } }); }
  cookies = { set: (name: string, value: string, o: { maxAge: number }) => writeCookie(name, value, o.maxAge), delete: removeCookie };
}
