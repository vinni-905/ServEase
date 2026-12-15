const request = require("supertest");
const app = require("../src/app");

describe("ServEase API Health Check", () => {
  test("GET /api/health should return healthy status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "healthy",
      application: "ServEase",
    });
  });
});