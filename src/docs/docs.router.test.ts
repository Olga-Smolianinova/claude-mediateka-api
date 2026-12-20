import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

describe("GET /docs", () => {
  it.each(["/docs", "/docs/"])(
    "returns the Swagger UI page at %s",
    async (path) => {
      const res = await request(app).get(path);

      expect(res.status).toBe(200);
      expect(res.type).toBe("text/html");
      expect(res.text).toContain('url: "/docs/openapi.yaml"');
    },
  );

  it("turns off the external Swagger validator", async () => {
    const res = await request(app).get("/docs");

    expect(res.text).toContain("validatorUrl: null");
  });

  it("does not need a valid session", async () => {
    const res = await request(app)
      .get("/docs")
      .set("Cookie", "session=unknown");

    expect(res.status).toBe(200);
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("returns the OpenAPI description as YAML", async () => {
    const res = await request(app)
      .get("/docs/openapi.yaml")
      .set("Cookie", "session=unknown");

    expect(res.status).toBe(200);
    expect(res.type).toMatch(/yaml/);
    expect(res.text).toMatch(/^openapi: 3\.1\.0/);
  });
});

describe("GET /docs assets", () => {
  it.each([
    ["/docs/swagger-ui.css", /css/],
    ["/docs/swagger-ui-bundle.js", /javascript/],
  ])("returns %s", async (path, type) => {
    const res = await request(app).get(path);

    expect(res.status).toBe(200);
    expect(res.type).toMatch(type);
  });
});

describe("GET /docs/unknown", () => {
  it("returns 404 like any other unknown route", async () => {
    const res = await request(app).get("/docs/unknown");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Route not found" });
  });
});
