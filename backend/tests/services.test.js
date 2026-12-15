const request = require("supertest");
const app = require("../src/app");

describe("ServEase Service Catalog", () => {
  test("GET /api/services should return a list of services", async () => {
    const response = await request(app).get("/api/services");

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.services)).toBe(true);
    expect(response.body.services.length).toBeGreaterThan(0);
  });
});