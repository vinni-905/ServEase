
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL = "http://192.168.1.9:5000/api";
const TOKEN_KEY = "servease_token";
const USER_KEY = "servease_user";

export default function App() {
  const [screen, setScreen] = useState("auth");
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("CUSTOMER");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [token, setToken] = useState("");
  const [user, setUser] = useState(null);

  const [services, setServices] = useState([]);
const [categories, setCategories] = useState([]);
const [bookings, setBookings] = useState([]);
const [providerJobs, setProviderJobs] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const [selectedService, setSelectedService] = useState(null);
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("09:00-10:00");
  const [address, setAddress] = useState("");

  const [reviewRating, setReviewRating] = useState("5");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewBooking, setReviewBooking] = useState(null);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    restoreSession();
  }, []);

  const api = async (path, options = {}, authToken = token) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(options.headers || {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  };

  const restoreSession = async () => {
  try {
    const savedToken = await AsyncStorage.getItem(TOKEN_KEY);
    const savedUser = await AsyncStorage.getItem(USER_KEY);

    if (savedToken && savedUser) {
      const parsedUser = JSON.parse(savedUser);

      if (
        parsedUser.role !== "CUSTOMER" &&
        parsedUser.role !== "PROVIDER"
      ) {
        await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
        return;
      }

      setToken(savedToken);
      setUser(parsedUser);

      if (parsedUser.role === "CUSTOMER") {
        setScreen("home");
        await loadCustomerData(savedToken);
      } else if (parsedUser.role === "PROVIDER") {
        setScreen("provider");
        await loadProviderJobs(savedToken);
      }
    }
  } catch (error) {
    console.log("Session restore:", error.message);
  }
};

    const loadCustomerData = async (authToken = token) => {
    try {
      const [serviceData, categoryData, bookingData] = await Promise.all([
        api("/services", {}, authToken),
        api("/services/categories", {}, authToken),
        api("/bookings/mine", {}, authToken),
      ]);

      setServices(
        Array.isArray(serviceData)
          ? serviceData
          : serviceData.services || []
      );

      setCategories(
        Array.isArray(categoryData)
          ? categoryData
          : categoryData.categories || []
      );

      setBookings(
        Array.isArray(bookingData)
          ? bookingData
          : bookingData.bookings || []
      );
    } catch (error) {
      setMessage(error.message);
    }
  };

  const loadProviderJobs = async (authToken = token) => {
    try {
      const data = await api(
        "/bookings/provider/jobs",
        {},
        authToken
      );

      setProviderJobs(
        Array.isArray(data)
          ? data
          : data.bookings || data.jobs || []
      );
    } catch (error) {
      setMessage(error.message);
    }
  };

  const updateProviderJob = async (bookingId, action) => {
    setLoading(true);

    try {
      await api(`/bookings/${bookingId}/${action}`, {
        method: "POST",
      });

      Alert.alert(
        "Success",
        action === "accept"
          ? "Booking accepted successfully."
          : action === "start"
          ? "Job started successfully."
          : "Job marked as completed."
      );

      await loadProviderJobs();
    } catch (error) {
      Alert.alert("Action failed", error.message);
    } finally {
      setLoading(false);
    }
  };



      
  


  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing details", "Enter your email and password.");
      return;
    }

    if (mode === "register" && !name.trim()) {
      Alert.alert("Missing details", "Enter your full name.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const endpoint =
        mode === "login" ? "/auth/login" : "/auth/register";

      const payload =
        mode === "login"
          ? { email: email.trim(), password }
          : {
              name: name.trim(),
              email: email.trim(),
              password,
              role,
            };

      const data = await api(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      }, "");

      if (mode === "register") {
        Alert.alert(
          "Registration successful",
          data.message || "Please sign in with your account."
        );
        setMode("login");
        setPassword("");
        return;
      }

      if (!data.token) {
        throw new Error("Authentication token was not returned.");
      }

     


      const loggedInUser = data.user;

      await AsyncStorage.setItem(TOKEN_KEY, data.token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(loggedInUser));

      setToken(data.token);
      setUser(loggedInUser);

      if (loggedInUser?.role === "CUSTOMER") {
  setScreen("home");
  await loadCustomerData(data.token);
} else if (loggedInUser?.role === "PROVIDER") {
  setScreen("provider");
  await loadProviderJobs(data.token);
} else {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
  setToken("");
  setUser(null);
  throw new Error("This mobile app supports customer and provider accounts only.");
}
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);

    setToken("");
    setUser(null);
    setServices([]);
    setBookings([]);
    setScreen("auth");
    setMode("login");
    setPassword("");
    setMessage("");
  };

  const openBooking = (service) => {
    setSelectedService(service);
    setDate("");
    setSlot("09:00-10:00");
    setAddress("");
    setScreen("book");
  };

  const createBooking = async () => {
    if (!date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert("Invalid date", "Use YYYY-MM-DD format.");
      return;
    }

    if (!address.trim() || address.trim().length < 10) {
      Alert.alert("Invalid address", "Enter an address of at least 10 characters.");
      return;
    }

    setLoading(true);

    try {
      await api("/bookings", {
        method: "POST",
        body: JSON.stringify({
          serviceId: selectedService.id,
          date,
          slot,
          address: address.trim(),
        }),
      });

      Alert.alert("Booking created", "Your booking is now pending.");
      setSelectedService(null);
      setScreen("bookings");
      await loadCustomerData();
    } catch (error) {
      Alert.alert("Booking failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  const cancelBooking = (bookingId) => {
    Alert.alert(
      "Cancel booking",
      "Are you sure you want to cancel this booking?",
      [
        { text: "Keep booking", style: "cancel" },
        {
          text: "Cancel booking",
          style: "destructive",
          onPress: async () => {
            try {
              await api(`/bookings/${bookingId}/cancel`, {
                method: "POST",
              });
              await loadCustomerData();
              Alert.alert("Cancelled", "Your booking has been cancelled.");
            } catch (error) {
              Alert.alert("Error", error.message);
            }
          },
        },
      ]
    );
  };

  const submitReview = async () => {
    const rating = Number(reviewRating);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      Alert.alert("Invalid rating", "Choose a rating from 1 to 5.");
      return;
    }

    try {
      await api(`/bookings/${reviewBooking.id}/reviews`, {
        method: "POST",
        body: JSON.stringify({
          rating,
          comment: reviewComment.trim(),
        }),
      });

      Alert.alert("Thank you!", "Your review has been submitted.");
      setReviewBooking(null);
      setReviewComment("");
      await loadCustomerData();
    } catch (error) {
      Alert.alert("Review failed", error.message);
    }
  };

  const filteredServices = services.filter((service) => {
    const matchesSearch =
      service.name?.toLowerCase().includes(search.toLowerCase()) ||
      service.description?.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      !category || service.category?.name === category;

    return matchesSearch && matchesCategory;
  });

  const money = (price) => `₹${Number(price).toLocaleString("en-IN")}`;

  const statusColor = (status) => {
    if (status === "COMPLETED") return "#15803d";
    if (status === "CANCELLED") return "#dc2626";
    if (status === "ACCEPTED" || status === "IN_PROGRESS") return "#2563eb";
    return "#b45309";
  };

  const Button = ({ title, onPress, secondary = false }) => (
    <TouchableOpacity
      style={[styles.button, secondary && styles.secondaryButton]}
      onPress={onPress}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  if (screen === "auth") {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.logo}>S</Text>
        <Text style={styles.title}>ServEase</Text>
        <Text style={styles.subtitle}>Home services, made simpler.</Text>

        <View style={styles.card}>
          <Text style={styles.heading}>
            {mode === "login" ? "Welcome Back" : "Create Account"}
          </Text>

          {mode === "register" && (
            <>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Your name"
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.label}>Register As</Text>
              <View style={styles.row}>
                {["CUSTOMER", "PROVIDER"].map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.categoryButton,
                      role === item && styles.categorySelected,
                    ]}
                    onPress={() => setRole(item)}
                  >
                    <Text style={role === item ? styles.selectedText : styles.categoryText}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <Button
            title={loading ? "Please wait..." : mode === "login" ? "Sign In" : "Register"}
            onPress={handleAuth}
          />

          {loading && <ActivityIndicator style={styles.loader} color="#263c8c" />}

          {!!message && <Text style={styles.message}>{message}</Text>}

          <TouchableOpacity
            onPress={() => {
              setMode(mode === "login" ? "register" : "login");
              setMessage("");
            }}
          >
            <Text style={styles.link}>
              {mode === "login"
                ? "New to ServEase? Create an account"
                : "Already registered? Sign in"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  if (screen === "home") {
    return (
      <View style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>ServEase</Text>
            <Text style={styles.headerSubtitle}>
              Hello, {user?.name || "Customer"}!
            </Text>
          </View>
          <TouchableOpacity onPress={logout}>
            <Text style={styles.logout}>Logout</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.welcome}>What service do you need today?</Text>

          <TextInput
            style={styles.input}
            placeholder="Search cleaning, plumbing..."
            value={search}
            onChangeText={setSearch}
          />

          <Text style={styles.sectionTitle}>Categories</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={[styles.categoryButton, !category && styles.categorySelected]}
              onPress={() => setCategory("")}
            >
              <Text style={!category ? styles.selectedText : styles.categoryText}>
                All
              </Text>
            </TouchableOpacity>

            {categories.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.categoryButton,
                  category === item.name && styles.categorySelected,
                ]}
                onPress={() => setCategory(item.name)}
              >
                <Text style={category === item.name ? styles.selectedText : styles.categoryText}>
                  {item.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.sectionTitle}>Available Services</Text>

          {filteredServices.map((service) => (
            <View key={service.id} style={styles.card}>
              <Text style={styles.serviceName}>{service.name}</Text>
              <Text style={styles.muted}>
                {service.category?.name || "Home Service"}
              </Text>
              <Text style={styles.description}>
                {service.description || "Professional home service."}
              </Text>
              <View style={styles.rowBetween}>
                <Text style={styles.price}>{money(service.price)}</Text>
                <Text style={styles.muted}>
                  {service.durationMins} mins
                </Text>
              </View>
              <Button title="Book Service" onPress={() => openBooking(service)} />
            </View>
          ))}

          {filteredServices.length === 0 && (
            <Text style={styles.muted}>No matching services found.</Text>
          )}

          {!!message && <Text style={styles.message}>{message}</Text>}
        </ScrollView>

        <View style={styles.bottomNav}>
          <TouchableOpacity onPress={() => setScreen("home")}>
            <Text style={styles.navActive}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setScreen("bookings")}>
            <Text style={styles.navText}>My Bookings</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (screen === "book") {
    return (
      <View style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Book a Service</Text>
          <TouchableOpacity onPress={() => setScreen("home")}>
            <Text style={styles.logout}>Back</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.serviceName}>{selectedService?.name}</Text>
            <Text style={styles.price}>{money(selectedService?.price)}</Text>

            <Text style={styles.label}>Booking Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              placeholder="2026-12-16"
              value={date}
              onChangeText={setDate}
            />

            <Text style={styles.label}>Select Time Slot</Text>
            {["09:00-10:00", "10:00-11:00", "11:00-12:00", "14:00-15:00", "15:00-16:00"].map((item) => (
              <TouchableOpacity
                key={item}
                style={[styles.slot, slot === item && styles.slotSelected]}
                onPress={() => setSlot(item)}
              >
                <Text style={slot === item ? styles.selectedText : styles.categoryText}>
                  {item}
                </Text>
              </TouchableOpacity>
            ))}

            <Text style={styles.label}>Service Address</Text>
            <TextInput
              style={[styles.input, styles.addressInput]}
              placeholder="Enter your complete address"
              value={address}
              onChangeText={setAddress}
              multiline
            />

            <Button
              title={loading ? "Creating booking..." : "Confirm Booking"}
              onPress={createBooking}
            />
          </View>
        </ScrollView>
      </View>
    );
  }

  if (screen === "bookings") {
    return (
      <View style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Bookings</Text>
          <TouchableOpacity onPress={() => setScreen("home")}>
            <Text style={styles.logout}>Home</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Button title="Refresh Bookings" onPress={() => loadCustomerData()} />

          {bookings.map((booking) => (
            <View key={booking.id} style={styles.card}>
              <Text style={styles.serviceName}>{booking.service?.name || "Service"}</Text>

              <Text style={styles.muted}>Date: {String(booking.date).slice(0, 10)}</Text>
              <Text style={styles.muted}>Slot: {booking.slot}</Text>
              <Text style={styles.muted}>Address: {booking.address}</Text>

              <Text style={[styles.status, { color: statusColor(booking.status) }]}>
                {booking.status}
              </Text>

              {booking.provider && (
                <Text style={styles.muted}>
                  Provider: {booking.provider.name}
                </Text>
              )}

              {booking.status === "PENDING" && (
                <Button
                  title="Cancel Booking"
                  secondary
                  onPress={() => cancelBooking(booking.id)}
                />
              )}

              {booking.status === "COMPLETED" && !booking.review && (
                <Button
                  title="Write Review"
                  onPress={() => {
                    setReviewBooking(booking);
                    setReviewRating("5");
                    setReviewComment("");
                  }}
                />
              )}

              {booking.review && (
                <Text style={styles.muted}>
                  Your review: {booking.review.rating}/5
                </Text>
              )}
            </View>
          ))}

          {bookings.length === 0 && (
            <Text style={styles.muted}>You haven't made any bookings yet.</Text>
          )}
        </ScrollView>

        {reviewBooking && (
          <View style={styles.reviewOverlay}>
            <View style={styles.card}>
              <Text style={styles.heading}>Rate Your Service</Text>
              <Text style={styles.label}>Rating (1 to 5)</Text>
              <TextInput
                style={styles.input}
                value={reviewRating}
                onChangeText={setReviewRating}
                keyboardType="numeric"
              />
              <Text style={styles.label}>Comment</Text>
              <TextInput
                style={styles.input}
                placeholder="Share your experience"
                value={reviewComment}
                onChangeText={setReviewComment}
                multiline
              />
              <Button title="Submit Review" onPress={submitReview} />
              <Button
                title="Close"
                secondary
                onPress={() => setReviewBooking(null)}
              />
            </View>
          </View>
        )}

        <View style={styles.bottomNav}>
          <TouchableOpacity onPress={() => setScreen("home")}>
            <Text style={styles.navText}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setScreen("bookings")}>
            <Text style={styles.navActive}>My Bookings</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
if (screen === "provider") {
  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Provider Dashboard</Text>
          <Text style={styles.headerSubtitle}>
            Hello, {user?.name || "Provider"}!
          </Text>
        </View>

        <TouchableOpacity onPress={logout}>
          <Text style={styles.logout}>Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Button
          title="Refresh Jobs"
          onPress={() => loadProviderJobs()}
        />

        {providerJobs.map((job) => (
          <View key={job.id} style={styles.card}>
            <Text style={styles.serviceName}>
              {job.service?.name || "Home Service"}
            </Text>

            <Text style={styles.muted}>
              Date: {String(job.date).slice(0, 10)}
            </Text>
            <Text style={styles.muted}>Slot: {job.slot}</Text>
            <Text style={styles.muted}>Address: {job.address}</Text>
            <Text style={styles.muted}>
              Customer: {job.customer?.name || "Customer"}
            </Text>

            <Text
              style={[
                styles.status,
                { color: statusColor(job.status) },
              ]}
            >
              {job.status}
            </Text>

            {job.status === "PENDING" && !job.providerId && (
              <Button
                title="Accept Booking"
                onPress={() => updateProviderJob(job.id, "accept")}
              />
            )}

            {job.status === "ACCEPTED" && (
              <Button
                title="Start Job"
                onPress={() => updateProviderJob(job.id, "start")}
              />
            )}

            {job.status === "IN_PROGRESS" && (
              <Button
                title="Complete Job"
                onPress={() => updateProviderJob(job.id, "complete")}
              />
            )}
          </View>
        ))}

        {providerJobs.length === 0 && (
          <Text style={styles.muted}>
            No bookings available right now.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}
  return null;
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f7f8fc",
    padding: 22,
  },
  logo: {
    backgroundColor: "#263c8c",
    color: "#fff",
    fontSize: 36,
    fontWeight: "bold",
    paddingHorizontal: 23,
    paddingVertical: 10,
    borderRadius: 16,
    overflow: "hidden",
  },
  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#172554",
    marginTop: 12,
  },
  subtitle: {
    color: "#64748b",
    marginTop: 5,
    marginBottom: 24,
  },
  page: {
    flex: 1,
    backgroundColor: "#f7f8fc",
  },
  header: {
    backgroundColor: "#263c8c",
    paddingTop: 48,
    paddingHorizontal: 20,
    paddingBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
  },
  headerSubtitle: {
    color: "#dbeafe",
    marginTop: 4,
  },
  logout: {
    color: "#fff",
    fontWeight: "bold",
  },
  content: {
    padding: 16,
    paddingBottom: 35,
  },
  welcome: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#172554",
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 17,
    marginBottom: 15,
    elevation: 2,
  },
  heading: {
    fontSize: 22,
    color: "#172554",
    fontWeight: "bold",
    marginBottom: 12,
  },
  label: {
    color: "#334155",
    fontWeight: "600",
    marginTop: 13,
    marginBottom: 7,
  },
  input: {
    borderWidth: 1,
    borderColor: "#dbe2ef",
    borderRadius: 10,
    padding: 13,
    backgroundColor: "#fff",
    fontSize: 15,
  },
  addressInput: {
    minHeight: 85,
    textAlignVertical: "top",
  },
  button: {
    backgroundColor: "#263c8c",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 15,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 15,
  },
  secondaryButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#dc2626",
  },
  secondaryText: {
    color: "#dc2626",
  },
  link: {
    color: "#263c8c",
    textAlign: "center",
    fontWeight: "600",
    marginTop: 20,
  },
  message: {
    color: "#dc2626",
    textAlign: "center",
    marginTop: 12,
  },
  loader: {
    marginTop: 10,
  },
  row: {
    flexDirection: "row",
    gap: 9,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  categoryButton: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    marginRight: 8,
    marginBottom: 8,
  },
  categorySelected: {
    backgroundColor: "#263c8c",
    borderColor: "#263c8c",
  },
  categoryText: {
    color: "#334155",
    fontWeight: "600",
  },
  selectedText: {
    color: "#fff",
    fontWeight: "bold",
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#172554",
    marginTop: 22,
    marginBottom: 12,
  },
  serviceName: {
    color: "#172554",
    fontSize: 18,
    fontWeight: "bold",
  },
  description: {
    color: "#64748b",
    marginTop: 9,
  },
  muted: {
    color: "#64748b",
    marginTop: 6,
  },
  price: {
    color: "#15803d",
    fontSize: 19,
    fontWeight: "bold",
    marginTop: 10,
  },
  status: {
    fontWeight: "bold",
    marginTop: 12,
  },
  slot: {
    padding: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    marginTop: 8,
  },
  slotSelected: {
    backgroundColor: "#263c8c",
    borderColor: "#263c8c",
  },
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#fff",
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
  },
  navText: {
    color: "#64748b",
    fontWeight: "600",
  },
  navActive: {
    color: "#263c8c",
    fontWeight: "bold",
  },
  reviewOverlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(15,23,42,0.65)",
    justifyContent: "center",
    padding: 20,
  },
});
