
"use client";

import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

export default function AdminDashboard() {
  const [email, setEmail] = useState("admin@servease.demo");
  const [password, setPassword] = useState("Admin@123");
  const [token, setToken] = useState("");
  const [metrics, setMetrics] = useState(null);
  const [providers, setProviders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [serviceForm, setServiceForm] = useState({
  name: "",
  categoryId: "",
  price: "",
  durationMins: "60",
  description: "",
});
const [editingServiceId, setEditingServiceId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function request(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Request failed");
    }

    return data;
  }

  async function login(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (data.user?.role !== "ADMIN") {
        throw new Error("This account does not have admin access");
      }

      localStorage.setItem("serveaseAdminToken", data.token);
      setToken(data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadDashboard(currentToken = token) {
    if (!currentToken) return;

    setError("");

    try {
      const headers = {
        Authorization: `Bearer ${currentToken}`,
      };

      const [
  dashboardResponse,
  providerResponse,
  bookingResponse,
  serviceResponse,
  categoryResponse,
] = await Promise.all([
  fetch(`${API}/admin/dashboard`, { headers }),
  fetch(`${API}/admin/providers`, { headers }),
  fetch(`${API}/admin/bookings`, { headers }),
  fetch(`${API}/services/admin/all`, { headers }),
  fetch(`${API}/services/categories`, { headers }),
]);

      const dashboard = await dashboardResponse.json();
      const providerData = await providerResponse.json();
      const bookingData = await bookingResponse.json();
      const serviceData = await serviceResponse.json();
      const categoryData = await categoryResponse.json();

      if (!dashboardResponse.ok) {
        throw new Error(dashboard.message || "Unable to load dashboard");
      }
      if (!providerResponse.ok) {
        throw new Error(providerData.message || "Unable to load providers");
      }
      if (!bookingResponse.ok) {
        throw new Error(bookingData.message || "Unable to load bookings");
      }

      setMetrics(dashboard.metrics);
      setProviders(providerData.providers || []);
      setBookings(bookingData.bookings || []);
      setServices(serviceData.services || []);
      setCategories(categoryData.categories || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    const savedToken = localStorage.getItem("serveaseAdminToken");
    if (savedToken) setToken(savedToken);
  }, []);

  useEffect(() => {
    if (token) loadDashboard(token);
  }, [token]);

  async function changeProviderStatus(provider) {
    const newStatus =
      provider.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";

    try {
      await request(`/admin/providers/${provider.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  async function cancelBooking(id) {
    if (!window.confirm("Cancel this booking?")) return;

    try {
      await request(`/admin/bookings/${id}/cancel`, {
        method: "PATCH",
      });
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  async function reassignBooking(id) {
    const providerId = window.prompt("Enter the active provider ID:");
    if (!providerId) return;

    try {
      await request(`/admin/bookings/${id}/reassign`, {
        method: "PATCH",
        body: JSON.stringify({ providerId }),
      });
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

function resetServiceForm() {
  setServiceForm({
    name: "",
    categoryId: "",
    price: "",
    durationMins: "60",
    description: "",
  });
  setEditingServiceId(null);
}

async function saveService(event) {
  event.preventDefault();
  setError("");

  try {
    const payload = {
      name: serviceForm.name.trim(),
      categoryId: serviceForm.categoryId,
      price: Number(serviceForm.price),
      durationMins: Number(serviceForm.durationMins),
      description: serviceForm.description.trim(),
    };

    if (
      !payload.name ||
      !payload.categoryId ||
      !Number.isFinite(payload.price) ||
      payload.price <= 0 ||
      !Number.isInteger(payload.durationMins) ||
      payload.durationMins <= 0
    ) {
      throw new Error("Enter valid service details and pricing.");
    }

    await request(
      editingServiceId
        ? `/services/${editingServiceId}`
        : "/services",
      {
        method: editingServiceId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      }
    );

    resetServiceForm();
    await loadDashboard();
  } catch (err) {
    setError(err.message);
  }
}

function editService(service) {
  setEditingServiceId(service.id);
  setServiceForm({
    name: service.name || "",
    categoryId: service.categoryId || "",
    price: String(service.price ?? ""),
    durationMins: String(service.durationMins ?? 60),
    description: service.description || "",
  });
}


  function logout() {
    localStorage.removeItem("serveaseAdminToken");
    setToken("");
    setMetrics(null);
  }

  if (!token) {
    return (
      <main className="login-page">
        <form className="login-card" onSubmit={login}>
          <div className="brand-mark">S</div>
          <p className="eyebrow">SERVEASE MANAGEMENT</p>
          <h1>Admin Login</h1>
          <p className="muted">Sign in to manage your home service marketplace.</p>

          <label>Email address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="error">{error}</p>}

          <button className="primary-button" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
          <p className="login-note">Demo account is pre-filled for evaluation.</p>
        </form>
      </main>
    );
  }

  return (
    <main className="dashboard-page">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark small">S</div>
          <div>
            <strong>ServEase</strong>
            <span>Admin Console</span>
          </div>
        </div>
        <div className="top-actions">
          <span className="admin-label">Administrator</span>
          <button className="outline-button" onClick={() => loadDashboard()}>
            Refresh
          </button>
          <button className="outline-button" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      <section className="content">
        <div className="page-heading">
          <div>
            <p className="eyebrow">OVERVIEW</p>
            <h1>Dashboard</h1>
            <p className="muted">Monitor services, providers and bookings.</p>
          </div>
        </div>

        {error && <p className="error alert">{error}</p>}

        <div className="stats-grid">
          <StatCard label="Total users" value={metrics?.totalUsers ?? "—"} />
          <StatCard label="Active providers" value={metrics?.activeProviders ?? "—"} />
          <StatCard label="Total bookings" value={metrics?.totalBookings ?? "—"} />
          <StatCard
            label="Pending bookings"
            value={metrics?.bookingsByStatus?.PENDING ?? 0}
          />
        </div>

        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Booking status</h2>
              <p className="muted">Current booking distribution</p>
            </div>
          </div>
          <div className="status-grid">
            {["PENDING", "ACCEPTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"].map(
              (status) => (
                <div className="status-item" key={status}>
                  <span>{status.replace("_", " ")}</span>
                  <strong>{metrics?.bookingsByStatus?.[status] ?? 0}</strong>
                </div>
              )
            )}
          </div>
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>

<section className="panel">
  <div className="section-heading">
    <div>
      <h2>Service Management</h2>
      <p className="muted">Create services and manage categories, pricing and duration.</p>
    </div>
    <span className="count">{services.length} services</span>
  </div>

  <form onSubmit={saveService} className="service-form">
    <label>Service name</label>
    <input
      value={serviceForm.name}
      onChange={(e) =>
        setServiceForm({ ...serviceForm, name: e.target.value })
      }
      placeholder="Example: AC Repair"
      required
    />

    <label>Category</label>
    <select
      value={serviceForm.categoryId}
      onChange={(e) =>
        setServiceForm({ ...serviceForm, categoryId: e.target.value })
      }
      required
    >
      <option value="">Select category</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </select>

    <label>Price (₹)</label>
    <input
      type="number"
      min="1"
      step="0.01"
      value={serviceForm.price}
      onChange={(e) =>
        setServiceForm({ ...serviceForm, price: e.target.value })
      }
      placeholder="499"
      required
    />

    <label>Duration (minutes)</label>
    <input
      type="number"
      min="1"
      step="1"
      value={serviceForm.durationMins}
      onChange={(e) =>
        setServiceForm({ ...serviceForm, durationMins: e.target.value })
      }
      required
    />

    <label>Description</label>
    <textarea
      value={serviceForm.description}
      onChange={(e) =>
        setServiceForm({ ...serviceForm, description: e.target.value })
      }
      placeholder="Describe the service..."
    />

    <div className="action-group">
      <button className="primary-button" type="submit">
        {editingServiceId ? "Update service" : "Add service"}
      </button>

      {editingServiceId && (
        <button
          className="outline-button"
          type="button"
          onClick={resetServiceForm}
        >
          Cancel edit
        </button>
      )}
    </div>
  </form>

  <div className="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Service</th>
          <th>Category</th>
          <th>Price</th>
          <th>Duration</th>
          <th>Status</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {services.map((service) => (
          <tr key={service.id}>
            <td>{service.name}</td>
            <td>{service.category?.name || "—"}</td>
            <td>₹{Number(service.price).toFixed(2)}</td>
            <td>{service.durationMins} min</td>
            <td>
              <span className={`status-badge ${service.isActive ? "active" : "suspended"}`}>
                {service.isActive ? "ACTIVE" : "INACTIVE"}
              </span>
            </td>
            <td>
              <button
                type="button"
                className="table-button"
                onClick={() => editService(service)}
              >
                Edit
              </button>
              <button
                type="button"
                className="table-button"
                onClick={async () => {
                  try {
                    await request(`/services/${service.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({
                        isActive: !service.isActive,
                      }),
                    });
                    await loadDashboard();
                  } catch (err) {
                    setError(err.message);
                  }
                }}
              >
                {service.isActive ? "Deactivate" : "Activate"}
              </button>
            </td>
          </tr>
        ))}
        {services.length === 0 && (
          <tr>
            <td colSpan="6">No services found.</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>

              <h2>Provider management</h2>
              <p className="muted">Approve pending providers or suspend active accounts.</p>
            </div>
            <span className="count">{providers.length} providers</span>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {providers.map((provider) => (
                  <tr key={provider.id}>
                    <td>{provider.name}</td>
                    <td>{provider.email}</td>
                    <td>
                      <span className={`status-badge ${provider.status.toLowerCase()}`}>
                        {provider.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="table-button"
                        onClick={() => changeProviderStatus(provider)}
                      >
                        {provider.status === "ACTIVE" ? "Suspend" : "Approve"}
                      </button>
                    </td>
                  </tr>
                ))}
                {providers.length === 0 && (
                  <tr><td colSpan="4">No providers found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Booking management</h2>
              <p className="muted">View, reassign or cancel customer bookings.</p>
            </div>
            <span className="count">{bookings.length} bookings</span>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Customer</th>
                  <th>Date & slot</th>
                  <th>Provider</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.service?.name || "—"}</td>
                    <td>{booking.customer?.name || "—"}</td>
                    <td>
                      {new Date(booking.date).toLocaleDateString("en-IN")}
                      <br />
                      <span className="muted">{booking.slot}</span>
                    </td>
                    <td>{booking.provider?.name || "Unassigned"}</td>
                    <td>
                      <span className={`status-badge ${booking.status.toLowerCase()}`}>
                        {booking.status.replace("_", " ")}
                      </span>
                    </td>
                    <td>
                      <div className="action-group">
                        {!["COMPLETED", "CANCELLED"].includes(booking.status) && (
                          <>
                            <button
                              className="table-button"
                              onClick={() => reassignBooking(booking.id)}
                            >
                              Reassign
                            </button>
                            <button
                              className="danger-button"
                              onClick={() => cancelBooking(booking.id)}
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {bookings.length === 0 && (
                  <tr><td colSpan="6">No bookings found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer>ServEase · Home services, made simpler.</footer>
      </section>
    </main>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
