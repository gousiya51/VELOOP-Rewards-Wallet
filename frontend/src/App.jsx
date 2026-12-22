
import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";
import AdminDashboard from "./AdminDashboard";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [token, setToken] = useState(localStorage.getItem("token"));

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });

  const [wallet, setWallet] = useState({
    walletBalance: 0,
    totalRewards: 0,
  });

  const [transactions, setTransactions] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [payoutMethods, setPayoutMethods] = useState([]);
  const [selectedOption, setSelectedOption] = useState("upi_10");
  const [upiId, setUpiId] = useState("");
  const [withdrawals, setWithdrawals] = useState([]);

  const [withdrawalLoading, setWithdrawalLoading] = useState(false);
  const [withdrawalSubmitting, setWithdrawalSubmitting] = useState(false);
  const [withdrawalMessage, setWithdrawalMessage] = useState("");
  const [withdrawalError, setWithdrawalError] = useState("");

  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [rewardsLoading, setRewardsLoading] = useState(false);
  const [rewardsError, setRewardsError] = useState("");
  const [redemptionHistoryError, setRedemptionHistoryError] = useState("");

  const [redeemingId, setRedeemingId] = useState(null);
  const [redemptionMessage, setRedemptionMessage] = useState("");
  const [redemptionError, setRedemptionError] = useState("");

  const isDashboard = Boolean(token && user);
  const isAdmin = Boolean(token && user && user.role === "ADMIN");

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  // Form input
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Switch login/register
  const switchMode = (loginMode) => {
    setIsLogin(loginMode);
    setMessage("");
    setMessageType("");

    setFormData({
      name: "",
      email: "",
      password: "",
    });
  };

  // Login and registration
  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setMessageType("");

    try {
      const endpoint = isLogin ? "login" : "register";

      const payload = isLogin
        ? {
            email: formData.email.trim(),
            password: formData.password,
          }
        : {
            name: formData.name.trim(),
            email: formData.email.trim(),
            password: formData.password,
          };

      const response = await axios.post(
        `${API_URL}/users/${endpoint}`,
        payload
      );

      if (isLogin) {
        if (!response.data.token || !response.data.user) {
          throw new Error("Login response is missing user or token.");
        }

        localStorage.setItem("token", response.data.token);
        localStorage.setItem("user", JSON.stringify(response.data.user));

        setToken(response.data.token);
        setUser(response.data.user);

        setMessageType("success");
        setMessage("Login successful!");
      } else {
        setMessageType("success");
        setMessage(
          response.data.message || "Registration successful! Please login."
        );

        setIsLogin(true);

        setFormData({
          name: "",
          email: formData.email,
          password: "",
        });
      }
    } catch (error) {
      console.error("Authentication error:", error);

      setMessageType("error");
      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Unable to connect to the backend."
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch wallet and transactions
  const fetchDashboard = async () => {
    try {
      const [walletResponse, transactionResponse] = await Promise.all([
        axios.get(`${API_URL}/wallet`, authConfig),
        axios.get(`${API_URL}/wallet/transactions`, authConfig),
      ]);

      setWallet({
        walletBalance: walletResponse.data.walletBalance ?? 0,
        totalRewards: walletResponse.data.totalRewards ?? 0,
      });

      setTransactions(transactionResponse.data.transactions || []);
      setDashboardError("");
    } catch (error) {
      console.error("Dashboard API error:", error);

      setDashboardError(
        error.response?.data?.message ||
          "Could not load dashboard information."
      );
    }
  };

  // Fetch available rewards
  const fetchRewards = async () => {
    setRewardsLoading(true);
    setRewardsError("");

    try {
      const response = await axios.get(
        `${API_URL}/rewards`,
        authConfig
      );

      setRewards(
        (response.data.rewards || []).filter(
          (reward) => reward.isActive
        )
      );
    } catch (error) {
      console.error("Rewards API error:", error);

      setRewardsError(
        error.response?.data?.message ||
          "Could not load available rewards."
      );
    } finally {
      setRewardsLoading(false);
    }
  };

  // Fetch redemption history
  const fetchRedemptions = async () => {
    setRedemptionHistoryError("");

    try {
      const response = await axios.get(
        `${API_URL}/rewards/my-redemptions`,
        authConfig
      );

      setRedemptions(response.data.redemptions || []);
    } catch (error) {
      console.error("Redemption history error:", error);

      setRedemptionHistoryError(
        error.response?.data?.message ||
          "Could not load redemption history."
      );
    }
  };

  // Fetch payout options
  const fetchPayoutOptions = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/payout/options`,
        authConfig
      );

      setPayoutMethods(
        (response.data.payoutMethods || []).filter(
          (method) =>
            method.method === "UPI" &&
            method.options?.some((option) => option.enabled !== false)
        )
      );
    } catch (error) {
      console.error("Payout options error:", error);

      setWithdrawalError(
        error.response?.data?.message ||
          "Could not load withdrawal options."
      );
    }
  };

  // Fetch withdrawal history
  const fetchWithdrawalHistory = async () => {
    setWithdrawalLoading(true);

    try {
      const response = await axios.get(
        `${API_URL}/payout/history`,
        authConfig
      );

      setWithdrawals(response.data.withdrawals || []);
    } catch (error) {
      console.error("Withdrawal history error:", error);

      setWithdrawalError(
        error.response?.data?.message ||
          "Could not load withdrawal history."
      );
    } finally {
      setWithdrawalLoading(false);
    }
  };

  // Submit withdrawal request
  const handleWithdrawal = async (e) => {
    e.preventDefault();

    setWithdrawalMessage("");
    setWithdrawalError("");

    const method = payoutMethods.find(
      (item) => item.method === "UPI"
    );

    const option = method?.options?.find(
      (item) =>
        item.optionId === selectedOption &&
        item.enabled !== false
    );

    if (!option) {
      setWithdrawalError(
        "Please select a valid withdrawal option."
      );
      return;
    }

    if (!upiId.trim()) {
      setWithdrawalError(
        "Please enter a demonstration UPI ID."
      );
      return;
    }

    if (wallet.walletBalance < option.requiredVEs) {
      setWithdrawalError(
        "Insufficient VEs for this withdrawal."
      );
      return;
    }

    const confirmed = window.confirm(
      `Submit a demonstration withdrawal request for ₹${option.payoutValue} using ${option.requiredVEs} VEs? No actual payment will be transferred.`
    );

    if (!confirmed) return;

    setWithdrawalSubmitting(true);

    try {
      const idempotencyKey =
        `withdraw-${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const response = await axios.post(
        `${API_URL}/payout/withdraw`,
        {
          method: "UPI",
          optionId: option.optionId,
          payoutDetails: {
            upiId: upiId.trim(),
          },
        },
        {
          ...authConfig,
          headers: {
            ...authConfig.headers,
            "Idempotency-Key": idempotencyKey,
          },
        }
      );

      setWithdrawalMessage(
        response.data.message ||
          "Demonstration withdrawal request submitted successfully. No actual payment has been made."
      );

      setUpiId("");

      await Promise.all([
        fetchDashboard(),
        fetchWithdrawalHistory(),
      ]);
    } catch (error) {
      console.error("Withdrawal submission error:", error);

      setWithdrawalError(
        error.response?.data?.message ||
          "Unable to submit withdrawal request."
      );
    } finally {
      setWithdrawalSubmitting(false);
    }
  };

  // Load user dashboard after login
  useEffect(() => {
    if (!isDashboard || isAdmin) return;

    const loadDashboard = async () => {
      setDashboardLoading(true);
      setDashboardError("");

      await Promise.all([
        fetchDashboard(),
        fetchRewards(),
        fetchRedemptions(),
        fetchPayoutOptions(),
        fetchWithdrawalHistory(),
      ]);

      setDashboardLoading(false);
    };

    loadDashboard();
  }, [isDashboard, token, isAdmin]);

  // Redeem reward
  const handleRedeem = async (reward) => {
    if (wallet.walletBalance < reward.pointsRequired) {
      setRedemptionError("Insufficient VEs in your wallet.");
      setRedemptionMessage("");
      return;
    }

    if (reward.stock <= 0) {
      setRedemptionError("This reward is out of stock.");
      setRedemptionMessage("");
      return;
    }

    const confirmed = window.confirm(
      `Do you want to redeem ${reward.title} for ${reward.pointsRequired} VEs?`
    );

    if (!confirmed) return;

    setRedeemingId(reward._id);
    setRedemptionMessage("");
    setRedemptionError("");

    try {
      const response = await axios.post(
        `${API_URL}/rewards/redeem`,
        {
          rewardId: reward._id,
        },
        authConfig
      );

      setRedemptionMessage(
        response.data.message || "Reward redeemed successfully!"
      );

      await Promise.all([
        fetchDashboard(),
        fetchRewards(),
        fetchRedemptions(),
      ]);
    } catch (error) {
      console.error("Redemption error:", error);

      setRedemptionError(
        error.response?.data?.message ||
          "Unable to redeem this reward."
      );
    } finally {
      setRedeemingId(null);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);

    setWallet({
      walletBalance: 0,
      totalRewards: 0,
    });

    setTransactions([]);
    setRewards([]);
    setRedemptions([]);
    setWithdrawals([]);

    setDashboardError("");
    setRewardsError("");
    setRedemptionHistoryError("");
    setWithdrawalError("");
    setWithdrawalMessage("");
    setRedemptionMessage("");
    setRedemptionError("");
    setMessage("");
    setIsLogin(true);
  };

  // ADMIN DASHBOARD
  if (isAdmin) {
    return (
      <AdminDashboard
        token={token}
        user={user}
        onLogout={handleLogout}
      />
    );
  }

  // USER DASHBOARD
  if (isDashboard) {
    return (
      <div className="auth-page">
        <nav className="navbar">
          <div className="brand">
            <span className="brand-icon">V</span>
            <span>
              VELoop <b>Rewards</b>
            </span>
          </div>

          <button
            onClick={handleLogout}
            style={{
              border: "none",
              padding: "11px 20px",
              borderRadius: "8px",
              background: "#087c58",
              color: "white",
              cursor: "pointer",
              fontWeight: "600",
            }}
          >
            Logout
          </button>
        </nav>

        <div
          style={{
            width: "90%",
            maxWidth: "1100px",
            margin: "18px auto 0",
            padding: "14px 18px",
            background: "#fff8e8",
            border: "1px solid #ead7a5",
            borderRadius: "10px",
            color: "#654d19",
            fontSize: "13px",
            lineHeight: "1.6",
          }}
        >
          <strong>Academic Project Demonstration</strong>
          <p style={{ marginTop: "5px" }}>
            VEs are demonstration reward points, not real money.
            Withdrawal requests are recorded for demonstration and
            admin review only. This application does not transfer
            actual UPI or bank payments.
          </p>
        </div>

        <main
          style={{
            width: "90%",
            maxWidth: "1100px",
            margin: "35px auto",
            flex: 1,
          }}
        >
          <div style={{ marginBottom: "30px" }}>
            <span
              style={{
                color: "#087c58",
                fontSize: "12px",
                fontWeight: "700",
                letterSpacing: "1px",
              }}
            >
              USER DASHBOARD
            </span>

            <h1 style={{ marginTop: "10px", fontSize: "30px" }}>
              Welcome, {user.name}!
            </h1>

            <p style={{ color: "#77847d", marginTop: "8px" }}>
              Here's an overview of your rewards account.
            </p>
          </div>

          {dashboardError && (
            <div
              role="alert"
              style={{
                background: "#fdeaea",
                color: "#b42318",
                padding: "14px",
                borderRadius: "8px",
                marginBottom: "20px",
              }}
            >
              {dashboardError}
            </div>
          )}

          {dashboardLoading ? (
            <p>Loading your dashboard...</p>
          ) : (
            <>
              {/* WALLET CARDS */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "20px",
                  marginBottom: "35px",
                }}
              >
                <div
                  style={{
                    background: "linear-gradient(135deg, #075a42, #0b9566)",
                    color: "white",
                    padding: "28px",
                    borderRadius: "16px",
                  }}
                >
                  <p style={{ opacity: 0.85 }}>Wallet Balance</p>

                  <h2 style={{ fontSize: "32px", marginTop: "12px" }}>
                    {wallet.walletBalance} VEs
                  </h2>
                </div>

                <div
                  style={{
                    background: "white",
                    padding: "28px",
                    borderRadius: "16px",
                    border: "1px solid #e5ece7",
                  }}
                >
                  <p style={{ color: "#77847d" }}>Total Rewards</p>

                  <h2
                    style={{
                      color: "#087c58",
                      fontSize: "32px",
                      marginTop: "12px",
                    }}
                  >
                    {wallet.totalRewards} VEs
                  </h2>
                </div>
              </div>

              {/* AVAILABLE REWARDS */}
              <section
                style={{
                  background: "white",
                  padding: "25px",
                  borderRadius: "16px",
                  border: "1px solid #e5ece7",
                  marginBottom: "30px",
                }}
              >
                <h2 style={{ marginBottom: "8px" }}>
                  Available Rewards
                </h2>

                <p style={{ color: "#77847d", marginBottom: "20px" }}>
                  Explore rewards and redeem them using your VEs.
                </p>

                {redemptionMessage && (
                  <p
                    style={{
                      background: "#e7f6ed",
                      color: "#176b3a",
                      padding: "12px",
                      borderRadius: "8px",
                      marginBottom: "15px",
                    }}
                  >
                    {redemptionMessage}
                  </p>
                )}

                {redemptionError && (
                  <p
                    style={{
                      background: "#fdeaea",
                      color: "#b42318",
                      padding: "12px",
                      borderRadius: "8px",
                      marginBottom: "15px",
                    }}
                  >
                    {redemptionError}
                  </p>
                )}

                {rewardsLoading ? (
                  <p>Loading available rewards...</p>
                ) : rewardsError ? (
                  <p style={{ color: "#b42318" }}>{rewardsError}</p>
                ) : rewards.length === 0 ? (
                  <p style={{ color: "#77847d" }}>
                    No rewards are currently available.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                      gap: "18px",
                    }}
                  >
                    {rewards.map((reward) => {
                      const canAfford =
                        wallet.walletBalance >= reward.pointsRequired;

                      const inStock = reward.stock > 0;
                      const canRedeem = canAfford && inStock;

                      return (
                        <div
                          key={reward._id}
                          style={{
                            border: "1px solid #e5ece7",
                            borderRadius: "12px",
                            padding: "20px",
                          }}
                        >
                          <span
                            style={{
                              color: "#087c58",
                              fontSize: "12px",
                              fontWeight: "700",
                            }}
                          >
                            {reward.rewardType}
                          </span>

                          <h3 style={{ marginTop: "10px" }}>
                            {reward.title}
                          </h3>

                          <p
                            style={{
                              color: "#77847d",
                              marginTop: "8px",
                              minHeight: "40px",
                            }}
                          >
                            {reward.description}
                          </p>

                          <p style={{ marginTop: "15px" }}>
                            <b>{reward.pointsRequired} VEs</b>
                          </p>

                          <p
                            style={{
                              color: "#77847d",
                              fontSize: "13px",
                              marginTop: "6px",
                            }}
                          >
                            Stock: {reward.stock}
                          </p>

                          <div
                            style={{
                              marginTop: "15px",
                              padding: "10px",
                              borderRadius: "8px",
                              background: !inStock
                                ? "#fdeaea"
                                : canAfford
                                  ? "#e7f6ed"
                                  : "#fff4df",
                              color: !inStock
                                ? "#b42318"
                                : canAfford
                                  ? "#176b3a"
                                  : "#946200",
                              fontSize: "13px",
                              fontWeight: "600",
                            }}
                          >
                            {!inStock
                              ? "Out of stock"
                              : canAfford
                                ? "You can redeem this reward"
                                : `Need ${reward.pointsRequired - wallet.walletBalance} more VEs`}
                          </div>

                          <button
                            onClick={() => handleRedeem(reward)}
                            disabled={!canRedeem || redeemingId !== null}
                            style={{
                              width: "100%",
                              marginTop: "12px",
                              padding: "11px",
                              border: "none",
                              borderRadius: "8px",
                              background: canRedeem ? "#087c58" : "#cccccc",
                              color: "white",
                              fontWeight: "600",
                              cursor: canRedeem ? "pointer" : "not-allowed",
                            }}
                          >
                            {redeemingId === reward._id
                              ? "Redeeming..."
                              : "Redeem"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* WITHDRAWAL SECTION */}
              <section
                style={{
                  background: "white",
                  padding: "25px",
                  borderRadius: "16px",
                  border: "1px solid #e5ece7",
                  marginBottom: "30px",
                }}
              >
                <h2 style={{ marginBottom: "8px" }}>
                  Demonstration Withdrawal
                </h2>

                <p
                  style={{
                    color: "#77847d",
                    marginBottom: "12px",
                  }}
                >
                  This is a demonstration withdrawal workflow.
                  Requests are recorded for manual admin review.
                  No actual UPI or bank payment is transferred by
                  this application.
                </p>

                <div
                  style={{
                    background: "#fff8e8",
                    border: "1px solid #ead7a5",
                    color: "#654d19",
                    padding: "12px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    marginBottom: "20px",
                  }}
                >
                  Use demonstration details only. Do not enter
                  your real UPI ID or banking information.
                </div>

                {withdrawalMessage && (
                  <p
                    style={{
                      background: "#e7f6ed",
                      color: "#176b3a",
                      padding: "12px",
                      borderRadius: "8px",
                      marginBottom: "15px",
                    }}
                  >
                    {withdrawalMessage}
                  </p>
                )}

                {withdrawalError && (
                  <p
                    role="alert"
                    style={{
                      background: "#fdeaea",
                      color: "#b42318",
                      padding: "12px",
                      borderRadius: "8px",
                      marginBottom: "15px",
                    }}
                  >
                    {withdrawalError}
                  </p>
                )}

                <form onSubmit={handleWithdrawal}>
                  <div style={{ marginBottom: "18px" }}>
                    <label
                      style={{
                        display: "block",
                        marginBottom: "8px",
                      }}
                    >
                      Demonstration withdrawal amount
                    </label>

                    <select
                      value={selectedOption}
                      onChange={(e) =>
                        setSelectedOption(e.target.value)
                      }
                      required
                      style={{
                        width: "100%",
                        padding: "12px",
                        border: "1px solid #dce5df",
                        borderRadius: "8px",
                      }}
                    >
                      {payoutMethods
                        .find((item) => item.method === "UPI")
                        ?.options
                        .filter(
                          (option) => option.enabled !== false
                        )
                        .map((option) => (
                          <option
                            key={option.optionId}
                            value={option.optionId}
                          >
                            {option.name} - {option.requiredVEs} VEs
                          </option>
                        ))}
                    </select>
                  </div>

                  {(() => {
                    const option = payoutMethods
                      .find((item) => item.method === "UPI")
                      ?.options.find(
                        (item) =>
                          item.optionId === selectedOption
                      );

                    return option ? (
                      <p
                        style={{
                          color: "#087c58",
                          marginBottom: "15px",
                          fontWeight: "600",
                        }}
                      >
                        Demonstration amount: ₹{option.payoutValue}
                        <br />
                        Required: {option.requiredVEs} VEs
                        <br />
                        Your balance: {wallet.walletBalance} VEs
                        <br />
                        {wallet.walletBalance >= option.requiredVEs
                          ? "You have enough VEs for this demonstration request."
                          : `You need ${option.requiredVEs - wallet.walletBalance} more VEs.`}
                      </p>
                    ) : null;
                  })()}

                  <div style={{ marginBottom: "18px" }}>
                    <label
                      style={{
                        display: "block",
                        marginBottom: "8px",
                      }}
                    >
                      Demo UPI ID (do not enter a real payment ID)
                    </label>

                    <input
                      type="text"
                      placeholder="demo@upi"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      required
                      autoComplete="off"
                      style={{
                        width: "100%",
                        padding: "12px",
                        border: "1px solid #dce5df",
                        borderRadius: "8px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={
                      withdrawalSubmitting ||
                      payoutMethods.length === 0
                    }
                    style={{
                      width: "100%",
                      padding: "13px",
                      border: "none",
                      borderRadius: "8px",
                      background: "#087c58",
                      color: "white",
                      fontWeight: "600",
                      cursor:
                        withdrawalSubmitting ||
                        payoutMethods.length === 0
                          ? "not-allowed"
                          : "pointer",
                      opacity:
                        withdrawalSubmitting ||
                        payoutMethods.length === 0
                          ? 0.7
                          : 1,
                    }}
                  >
                    {withdrawalSubmitting
                      ? "Submitting..."
                      : "Submit Demonstration Request"}
                  </button>
                </form>

                <div style={{ marginTop: "30px" }}>
                  <h3 style={{ marginBottom: "15px" }}>
                    Withdrawal History
                  </h3>

                  {withdrawalLoading ? (
                    <p style={{ color: "#77847d" }}>
                      Loading withdrawal history...
                    </p>
                  ) : withdrawals.length === 0 ? (
                    <p style={{ color: "#77847d" }}>
                      No withdrawal requests found.
                    </p>
                  ) : (
                    <div style={{ overflowX: "auto" }}>
                      <table
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          textAlign: "left",
                        }}
                      >
                        <thead>
                          <tr>
                            <th style={{ padding: "12px" }}>
                              Amount
                            </th>
                            <th style={{ padding: "12px" }}>
                              VEs
                            </th>
                            <th style={{ padding: "12px" }}>
                              Payment Details
                            </th>
                            <th style={{ padding: "12px" }}>
                              Status
                            </th>
                            <th style={{ padding: "12px" }}>
                              Date
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {withdrawals.map((item) => (
                            <tr key={item._id}>
                              <td style={{ padding: "12px" }}>
                                ₹
                                {item.currencyAmount ??
                                  item.payoutAmount ??
                                  0}
                              </td>

                              <td style={{ padding: "12px" }}>
                                {item.requiredVEs} VEs
                              </td>

                              <td style={{ padding: "12px" }}>
                                {item.payoutDetails?.upiId
                                  ? "Demonstration details submitted"
                                  : "-"}
                              </td>

                              <td
                                style={{
                                  padding: "12px",
                                  fontWeight: "600",
                                  color:
                                    item.status === "APPROVED"
                                      ? "#087c58"
                                      : item.status === "REJECTED"
                                        ? "#b42318"
                                        : "#946200",
                                }}
                              >
                                {item.status}
                              </td>

                              <td style={{ padding: "12px" }}>
                                {item.createdAt
                                  ? new Date(
                                      item.createdAt
                                    ).toLocaleDateString()
                                  : "-"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>

              {/* REDEMPTION HISTORY */}
              <section
                style={{
                  background: "white",
                  padding: "25px",
                  borderRadius: "16px",
                  border: "1px solid #e5ece7",
                  marginBottom: "30px",
                }}
              >
                <h2 style={{ marginBottom: "20px" }}>
                  Redemption History
                </h2>

                {redemptionHistoryError && (
                  <p
                    style={{
                      color: "#b42318",
                      marginBottom: "12px",
                    }}
                  >
                    {redemptionHistoryError}
                  </p>
                )}

                {redemptions.length === 0 ? (
                  <p style={{ color: "#77847d" }}>
                    No redemption history found.
                  </p>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table
                      style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        textAlign: "left",
                      }}
                    >
                      <thead>
                        <tr>
                          <th style={{ padding: "12px" }}>
                            Reward
                          </th>
                          <th style={{ padding: "12px" }}>
                            Points Spent
                          </th>
                          <th style={{ padding: "12px" }}>
                            Status
                          </th>
                          <th style={{ padding: "12px" }}>
                            Date
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {redemptions.map((item) => (
                          <tr key={item._id}>
                            <td style={{ padding: "12px" }}>
                              {item.rewardTitle ||
                                item.rewardId?.title ||
                                item.reward?.title ||
                                item.rewardName ||
                                "Reward"}
                            </td>

                            <td style={{ padding: "12px" }}>
                              {item.pointsSpent ??
                                item.pointsRequired ??
                                "-"}{" "}
                              VEs
                            </td>

                            <td style={{ padding: "12px" }}>
                              {item.status || "SUCCESS"}
                            </td>

                            <td style={{ padding: "12px" }}>
                              {item.createdAt
                                ? new Date(
                                    item.createdAt
                                  ).toLocaleDateString()
                                : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* RECENT TRANSACTIONS */}
              <section
                style={{
                  background: "white",
                  padding: "25px",
                  borderRadius: "16px",
                  border: "1px solid #e5ece7",
                }}
              >
                <h2 style={{ marginBottom: "20px" }}>
                  Recent Transactions
                </h2>

                {transactions.length === 0 ? (
                  <p style={{ color: "#77847d" }}>
                    No transactions found.
                  </p>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table
                      style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        textAlign: "left",
                      }}
                    >
                      <thead>
                        <tr>
                          <th style={{ padding: "12px" }}>
                            Type
                          </th>
                          <th style={{ padding: "12px" }}>
                            Amount
                          </th>
                          <th style={{ padding: "12px" }}>
                            Description
                          </th>
                          <th style={{ padding: "12px" }}>
                            Date
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {transactions.map((item) => (
                          <tr key={item._id}>
                            <td style={{ padding: "12px" }}>
                              {item.type}
                            </td>

                            <td
                              style={{
                                padding: "12px",
                                color:
                                  item.type === "CREDIT"
                                    ? "#087c58"
                                    : "#b42318",
                                fontWeight: "600",
                              }}
                            >
                              {item.type === "CREDIT" ? "+" : "-"}
                              {item.amount} VEs
                            </td>

                            <td style={{ padding: "12px" }}>
                              {item.description}
                            </td>

                            <td style={{ padding: "12px" }}>
                              {item.createdAt
                                ? new Date(
                                    item.createdAt
                                  ).toLocaleDateString()
                                : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </main>

        <footer className="page-footer">
          © 2026 VELoop Rewards. All rights reserved.
        </footer>
      </div>
    );
  }

  // LOGIN AND REGISTRATION PAGE
  return (
    <div className="auth-page">
      <nav className="navbar">
        <div className="brand">
          <span className="brand-icon">V</span>
          <span>
            VELoop <b>Rewards</b>
          </span>
        </div>

        <span className="nav-tagline">
          Earn. Redeem. Repeat.
        </span>
      </nav>

      <div
        style={{
          maxWidth: "1100px",
          margin: "18px auto",
          padding: "16px 20px",
          background: "#fff8e8",
          border: "1px solid #ead7a5",
          borderRadius: "10px",
          color: "#654d19",
          fontSize: "14px",
          lineHeight: "1.6",
        }}
      >
        <strong>Academic Project Notice</strong>

        <p style={{ marginTop: "6px" }}>
          VELoop Rewards is currently an academic project.
          VEs are demonstration reward points, not real money.
          Wallet and withdrawal workflows demonstrate application
          functionality. Actual UPI or bank transfers are not
          currently integrated. Real-money payment support is
          planned as a future enhancement.
        </p>
      </div>

      <main className="auth-container">
        <section className="welcome-section">
          <div className="welcome-content">
            <span className="eyebrow">
              WELCOME TO VELOOP
            </span>

            <h1>
              Turn your everyday activities into rewards.
            </h1>

            <p>
              Earn reward points, grow your wallet and redeem
              exciting rewards with VELoop Rewards.
            </p>

            <div className="benefits">
              <div className="benefit">
                <span>✦</span>
                <div>
                  <h3>Earn VEs</h3>
                  <p>Collect points through activities.</p>
                </div>
              </div>

              <div className="benefit">
                <span>◈</span>
                <div>
                  <h3>Manage your wallet</h3>
                  <p>Track your rewards and transactions.</p>
                </div>
              </div>

              <div className="benefit">
                <span>♧</span>
                <div>
                  <h3>Redeem rewards</h3>
                  <p>Choose rewards you love.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="welcome-footer">
            Your rewards journey starts here.
          </div>
        </section>

        <section className="form-section">
          <div className="form-card">
            <div className="form-heading">
              <span className="form-label">
                YOUR REWARDS JOURNEY
              </span>

              <h2>
                {isLogin ? "Welcome back!" : "Create account"}
              </h2>

              <p>
                {isLogin
                  ? "Sign in to access your rewards wallet."
                  : "Join VELoop and start earning rewards."}
              </p>
            </div>

            <div className="auth-tabs">
              <button
                type="button"
                className={isLogin ? "active" : ""}
                onClick={() => switchMode(true)}
              >
                Login
              </button>

              <button
                type="button"
                className={!isLogin ? "active" : ""}
                onClick={() => switchMode(false)}
              >
                Register
              </button>
            </div>

            {message && (
              <div
                role="alert"
                style={{
                  padding: "12px",
                  marginBottom: "18px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  background:
                    messageType === "success"
                      ? "#e7f6ed"
                      : "#fdeaea",
                  color:
                    messageType === "success"
                      ? "#176b3a"
                      : "#b42318",
                }}
              >
                {message}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {!isLogin && (
                <div className="input-group">
                  <label>Full name</label>

                  <input
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    minLength={2}
                  />
                </div>
              )}

              <div className="input-group">
                <label>Email address</label>

                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                />
              </div>

              <div className="input-group">
                <label>Password</label>

                <div className="password-field">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={6}
                    autoComplete={
                      isLogin
                        ? "current-password"
                        : "new-password"
                    }
                  />

                  <button
                    type="button"
                    className="show-password"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {isLogin && (
                <div className="form-options">
                  <span>Secure login</span>
                  <span>VELoop Rewards</span>
                </div>
              )}

              <button
                type="submit"
                className="submit-button"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isLogin
                    ? "Sign In"
                    : "Create Account"}

                {!loading && <span>→</span>}
              </button>
            </form>

            <p className="switch-text">
              {isLogin
                ? "New to VELoop? "
                : "Already have an account? "}

              <button
                type="button"
                onClick={() => switchMode(!isLogin)}
              >
                {isLogin
                  ? "Create an account"
                  : "Login"}
              </button>
            </p>

            <div className="security-note">
              <span>🔒</span>
              Your account and rewards are protected.
            </div>
          </div>
        </section>
      </main>

      <footer className="page-footer">
        © 2026 VELoop Rewards. All rights reserved.
      </footer>
    </div>
  );
}

export default App;
