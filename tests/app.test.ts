import { describe, expect, test } from "bun:test";
import { app } from "../src/app";

describe("HTTP application", () => {
  test("reports health", async () => {
    const response = await app.handle(new Request("http://localhost/health"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  test("serves interactive OpenAPI documentation", async () => {
    const response = await app.handle(new Request("http://localhost/openapi"));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
  });

  test("generates the OpenAPI JSON document", async () => {
    const response = await app.handle(new Request("http://localhost/openapi/json"));
    const document = await response.json() as {
      info: { title: string };
      paths: Record<string, unknown>;
      tags: Array<{ name: string }>;
    };

    expect(response.status).toBe(200);
    expect(document.info.title).toBe("PMS Project API");
    expect(document.paths["/api/projects"]).toBeDefined();
    expect(document.paths["/api/projects/{id}/tasks"]).toBeDefined();
    expect(document.tags.some((tag) => tag.name === "Invoices")).toBe(true);
  });

  test("returns the standard validation error for an invalid project", async () => {
    const response = await app.handle(new Request("http://localhost/api/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "", budget_total: -1 }),
    }));
    const body = await response.json() as { success: boolean; message: string; request_id: string };

    expect(response.status).toBe(422);
    expect(body.success).toBe(false);
    expect(body.message).toBe("Validation failed");
    expect(body.request_id).toBeString();
  });

  test("returns 404 for unknown routes", async () => {
    const response = await app.handle(new Request("http://localhost/missing"));
    expect(response.status).toBe(404);
  });
});
