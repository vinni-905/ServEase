const request = require("supertest");
const app = require("../src/app");

describe("ServEase Authentication", () => {
  test("GET /api/bookings/mine should reject requests without a token", async () => {
    const response = await request(app).get("/api/bookings/mine");

    expect(response.status).toBe(401);
  });
});