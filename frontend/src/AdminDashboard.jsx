
import { useEffect, useState } from "react";
import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";
function AdminDashboard({ token, user, onLogout }) {
  const authConfig = {
    headers: { Authorization: `Bearer ${token}` },
  };

  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [withdrawalLoading, setWithdrawalLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [selectedUser, setSelectedUser] = useState(null);

  const [userHistory, setUserHistory] = useState({
    transactions: [],
    withdrawals: [],
    redemptions: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const cardStyle = {
    background: "white",
    border: "1px solid #e5ece7",
    borderRadius: "12px",
    padding: "20px",
  };

  const buttonStyle = {
    padding: "9px 14px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "600",
    margin: "3px",
  };

  // Fetch dashboard statistics
  const fetchStats = async () => {
    const response = await axios.get(
      `${API_URL}/admin/dashboard`,
      authConfig
    );

    setStats(response.data.dashboard || {});
  };

  // Fetch users
  const fetchUsers = async () => {
    const response = await axios.get(
      `${API_URL}/admin/users`,
      {
        ...authConfig,
        params: { page, limit: 10, search },
      }
    );

    setUsers(response.data.users || []);
    setPagination(response.data.pagination || {});
  };

  // Fetch all withdrawals
  const fetchWithdrawals = async () => {
    setWithdrawalLoading(true);

    try {
      const response = await axios.get(
        `${API_URL}/admin/withdrawals`,
        authConfig
      );

      setWithdrawals(response.data.withdrawals || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to fetch withdrawals."
      );
    } finally {
      setWithdrawalLoading(false);
    }
  };

  // Load dashboard data
  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      await Promise.all([
        fetchStats(),
        fetchUsers(),
        fetchWithdrawals(),
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load admin dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [page, search]);

  // Approve or reject withdrawal
  const reviewWithdrawal = async (withdrawalId, action) => {
    setError("");
    setActionMessage("");

    let requestBody = {};

    if (action === "reject") {
      const rejectionReason = window.prompt(
        "Enter the reason for rejecting this withdrawal:"
      );

      if (rejectionReason === null) return;

      if (!rejectionReason.trim()) {
        setError("Rejection reason is required.");
        return;
      }

      requestBody = {
        rejectionReason: rejectionReason.trim(),
      };
    }

    if (action === "approve") {
      const transactionReference = window.prompt(
        "Enter the real payment transaction reference. Only continue after you have actually sent the payout:"
      );

      if (transactionReference === null) return;

      if (!transactionReference.trim()) {
        setError("Transaction reference is required.");
        return;
      }

      const reviewNote = window.prompt(
        "Enter an optional review note:",
        "Payout completed"
      );

      if (reviewNote === null) return;

      if (
        !window.confirm(
          "Confirm that the payout has already been sent and the transaction reference is correct."
        )
      ) {
        return;
      }

      requestBody = {
        transactionReference: transactionReference.trim(),
        reviewNote: reviewNote.trim(),
      };
    }

    try {
      const response = await axios.patch(
        `${API_URL}/admin/withdrawals/${withdrawalId}/${action}`,
        requestBody,
        authConfig
      );

      setActionMessage(response.data.message);

      await Promise.all([
        fetchWithdrawals(),
        fetchStats(),
        fetchUsers(),
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        `Could not ${action} withdrawal.`
      );
    }
  };

  // Open individual user details
  const openUser = async (userId) => {
    setError("");
    setActionMessage("");

    try {
      const [details, transactions, withdrawals, redemptions] =
        await Promise.all([
          axios.get(`${API_URL}/admin/users/${userId}`, authConfig),
          axios.get(
            `${API_URL}/admin/users/${userId}/transactions`,
            authConfig
          ),
          axios.get(
            `${API_URL}/admin/users/${userId}/withdrawals`,
            authConfig
          ),
          axios.get(
            `${API_URL}/admin/users/${userId}/redemptions`,
            authConfig
          ),
        ]);

      setSelectedUser(details.data.user);

      setUserHistory({
        transactions: transactions.data.transactions || [],
        withdrawals: withdrawals.data.withdrawals || [],
        redemptions: redemptions.data.redemptions || [],
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Could not load user information."
      );
    }
  };

  // Block or unblock user
  const updateBlockStatus = async (selected) => {
    const newStatus = !selected.isBlocked;

    if (
      !window.confirm(
        `Are you sure you want to ${newStatus ? "block" : "unblock"} ${selected.name}?`
      )
    ) return;

    try {
      const response = await axios.patch(
        `${API_URL}/admin/users/${selected._id}/status`,
        { isBlocked: newStatus },
        authConfig
      );

      setActionMessage(response.data.message);

      await fetchUsers();

      if (selectedUser?._id === selected._id) {
        setSelectedUser({
          ...selectedUser,
          isBlocked: newStatus,
        });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Could not update user status."
      );
    }
  };

  // Credit or debit user wallet
  const adjustWallet = async (selected, type) => {
    const amountText = window.prompt(
      `Enter the number of VEs to ${type.toLowerCase()} for ${selected.name}:`
    );

    if (amountText === null) return;

    const amount = Number(amountText);

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError("Enter a valid positive whole number.");
      return;
    }

    const description = window.prompt(
      "Enter a transaction description:",
      `Admin ${type.toLowerCase()}`
    );

    if (description === null) return;

    try {
      const response = await axios.patch(
        `${API_URL}/admin/users/${selected._id}/wallet/${type.toLowerCase()}`,
        { amount, description },
        authConfig
      );

      setActionMessage(
        `${response.data.message}. New balance: ${response.data.walletBalance} VEs`
      );

      await fetchUsers();

      if (selectedUser?._id === selected._id) {
        await openUser(selected._id);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Wallet adjustment failed."
      );
    }
  };

  const formatDate = (date) =>
    date ? new Date(date).toLocaleDateString() : "-";

  const formatVE = (amount) => `${amount ?? 0} VEs`;

  if (loading) {
    return <div style={{ padding: 40 }}>Loading admin dashboard...</div>;
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "#f3f7f4",
      fontFamily: "Arial, sans-serif",
      color: "#24352c",
    }}>

      {/* Navigation */}
      <nav style={{
        background: "#075a42",
        color: "white",
        padding: "18px 5%",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 12,
      }}>
        <h2>VELoop Rewards | Admin</h2>

        <div>
          <span style={{ marginRight: 15 }}>
            {user?.name}
          </span>

          <button
            onClick={onLogout}
            style={{
              ...buttonStyle,
              background: "white",
              color: "#075a42",
            }}
          >
            Logout
          </button>
        </div>
      </nav>

      <main style={{
        width: "90%",
        maxWidth: 1200,
        margin: "35px auto",
      }}>

        <h1>Admin Dashboard</h1>

        <p style={{ color: "#77847d" }}>
          Manage users, wallets, withdrawals and reward activity.
        </p>

        {/* Error message */}
        {error && (
          <div style={{
            background: "#fdeaea",
            color: "#b42318",
            padding: 12,
            borderRadius: 8,
            marginTop: 15,
          }}>
            {error}
          </div>
        )}

        {/* Success message */}
        {actionMessage && (
          <div style={{
            background: "#e7f6ed",
            color: "#176b3a",
            padding: 12,
            borderRadius: 8,
            marginTop: 15,
          }}>
            {actionMessage}
          </div>
        )}

        {/* Dashboard Overview */}
        <h2 style={{ marginTop: 30 }}>Overview</h2>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 15,
          marginTop: 15,
        }}>
          {[
            ["Total Users", stats.totalUsers],
            ["Total Withdrawals", stats.totalWithdrawals],
            ["Pending Withdrawals", stats.pendingWithdrawals],
            ["Approved Withdrawals", stats.approvedWithdrawals],
            ["Rejected Withdrawals", stats.rejectedWithdrawals],
            ["Total Redemptions", stats.totalRedemptions],
            ["VEs Credited", stats.totalVEsCredited],
            ["VEs Debited", stats.totalVEsDebited],
          ].map(([label, value]) => (
            <div key={label} style={cardStyle}>
              <p style={{ color: "#77847d" }}>{label}</p>
              <h2 style={{ color: "#087c58", marginTop: 10 }}>
                {value ?? 0}
              </h2>
            </div>
          ))}
        </div>

        {/* Withdrawal Management */}
        <section style={{ ...cardStyle, marginTop: 30 }}>
          <h2>Withdrawal Management</h2>

          {withdrawalLoading ? (
            <p>Loading withdrawals...</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
              }}>
                <thead>
                  <tr>
                    {[
                      "User",
                      "Method",
                      "Amount",
                      "Required VEs",
                      "Payout Details",
                      "Status",
                      "Date",
                      "Transaction Reference",
                      "Review Note",
                      "Actions",
                    ].map((heading) => (
                      <th key={heading} style={{
                        padding: 12,
                        borderBottom: "1px solid #ddd",
                      }}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {withdrawals.map((item) => (
                    <tr key={item._id}>
                      <td style={{ padding: 12 }}>
                        {item.userId?.name || "Unknown"}
                        <br />
                        {item.userId?.email || "-"}
                      </td>

                      <td style={{ padding: 12 }}>
                        {item.method || "-"}
                      </td>

                      <td style={{ padding: 12 }}>
                        {item.currencyAmount ?? item.payoutAmount ?? 0} {item.currency || ""}
                      </td>

                      <td style={{ padding: 12 }}>
                        {formatVE(item.requiredVEs)}
                      </td>

                      <td style={{ padding: 12 }}>
                        {item.payoutDetails?.upiId ||
                          item.payoutDetails?.accountNumber ||
                          "-"}
                      </td>

                      <td style={{ padding: 12 }}>
                        <strong>{item.status}</strong>
                      </td>

                      <td style={{ padding: 12 }}>
                        {formatDate(item.createdAt)}
                      </td>

                      <td style={{ padding: 12 }}>
                        {item.transactionReference || "-"}
                      </td>

                      <td style={{ padding: 12 }}>
                        {item.reviewNote || "-"}
                      </td>

                      <td style={{ padding: 12 }}>
                        {String(item.status || "").trim().toUpperCase() === "PENDING" ? (
                          <>
                            <button
                              onClick={() =>
                                reviewWithdrawal(item._id, "approve")
                              }
                              style={{
                                ...buttonStyle,
                                background: "#087c58",
                                color: "white",
                              }}
                            >
                              Approve
                            </button>

                            <button
                              onClick={() =>
                                reviewWithdrawal(item._id, "reject")
                              }
                              style={{
                                ...buttonStyle,
                                background: "#b42318",
                                color: "white",
                              }}
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  ))}

                  {withdrawals.length === 0 && (
                    <tr>
                      <td colSpan="10" style={{ padding: 20 }}>
                        No withdrawals found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <button
            onClick={fetchWithdrawals}
            style={{
              ...buttonStyle,
              background: "#087c58",
              color: "white",
              marginTop: 15,
            }}
          >
            Refresh Withdrawals
          </button>
        </section>

        {/* User Management */}
        <section style={{ ...cardStyle, marginTop: 30 }}>
          <h2>User Management</h2>

          <input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search users by name or email..."
            style={{
              width: "100%",
              maxWidth: 450,
              padding: 12,
              border: "1px solid #ccd8d0",
              borderRadius: 8,
              margin: "18px 0",
              boxSizing: "border-box",
            }}
          />

          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
            }}>
              <thead>
                <tr>
                  {["Name", "Email", "Wallet Balance", "Status", "Actions"].map(
                    (heading) => (
                      <th key={heading} style={{
                        padding: 12,
                        borderBottom: "1px solid #ddd",
                      }}>
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>

              <tbody>
                {users.map((item) => (
                  <tr key={item._id}>
                    <td style={{ padding: 12 }}>{item.name}</td>
                    <td style={{ padding: 12 }}>{item.email}</td>

                    <td style={{ padding: 12 }}>
                      {formatVE(item.walletBalance)}
                    </td>

                    <td style={{ padding: 12 }}>
                      {item.isBlocked ? "Blocked" : "Active"}
                    </td>

                    <td style={{ padding: 12 }}>
                      <div style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: "8px",
                      }}>
                        <button
                          onClick={() => openUser(item._id)}
                          style={{
                            ...buttonStyle,
                            background: "#087c58",
                            color: "white",
                          }}
                        >
                          View
                        </button>

                        <button
                          onClick={() => updateBlockStatus(item)}
                          style={{
                            ...buttonStyle,
                            background: item.isBlocked ? "#087c58" : "#b42318",
                            color: "white",
                          }}
                        >
                          {item.isBlocked ? "Unblock" : "Block"}
                        </button>

                        {/* Credit and Debit buttons stay together */}
                        <div style={{
                          display: "flex",
                          flexDirection: "row",
                          alignItems: "center",
                          gap: "8px",
                          flexWrap: "nowrap",
                        }}>
                          <button
                            onClick={() => adjustWallet(item, "CREDIT")}
                            style={{
                              ...buttonStyle,
                              background: "#e7f6ed",
                              color: "#176b3a",
                            }}
                          >
                            Credit
                          </button>

                          <button
                            onClick={() => adjustWallet(item, "DEBIT")}
                            style={{
                              ...buttonStyle,
                              background: "#fff0e8",
                              color: "#b42318",
                            }}
                          >
                            Debit
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}

                {users.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ padding: 20 }}>
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div style={{
            display: "flex",
            gap: 12,
            alignItems: "center",
            marginTop: 20,
          }}>
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              style={buttonStyle}
            >
              Previous
            </button>

            <span>
              Page {pagination.currentPage || 1} of {pagination.totalPages || 1}
            </span>

            <button
              disabled={page >= (pagination.totalPages || 1)}
              onClick={() => setPage(page + 1)}
              style={buttonStyle}
            >
              Next
            </button>
          </div>
        </section>

        {/* Individual User Details */}
        {selectedUser && (
          <section style={{ ...cardStyle, marginTop: 30 }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 10,
            }}>
              <h2>User Details</h2>

              <button
                onClick={() => setSelectedUser(null)}
                style={buttonStyle}
              >
                Close
              </button>
            </div>

            <p><b>Name:</b> {selectedUser.name}</p>
            <p><b>Email:</b> {selectedUser.email}</p>
            <p><b>Wallet:</b> {formatVE(selectedUser.walletBalance)}</p>
            <p>
              <b>Status:</b>{" "}
              {selectedUser.isBlocked ? "Blocked" : "Active"}
            </p>

            {/* Transactions */}
            <h3 style={{ marginTop: 25 }}>Transactions</h3>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", textAlign: "left" }}>
                <tbody>
                  {userHistory.transactions.map((item) => (
                    <tr key={item._id}>
                      <td>{item.type}</td>
                      <td>{formatVE(item.amount)}</td>
                      <td>{item.description}</td>
                      <td>{formatDate(item.createdAt)}</td>
                    </tr>
                  ))}

                  {userHistory.transactions.length === 0 && (
                    <tr>
                      <td>No transactions found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* User Withdrawals */}
            <h3 style={{ marginTop: 25 }}>Withdrawals</h3>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", textAlign: "left" }}>
                <tbody>
                  {userHistory.withdrawals.map((item) => (
                    <tr key={item._id}>
                      <td>
                        {formatVE(item.requiredVEs ?? item.amount)}
                      </td>
                      <td>{item.status}</td>
                      <td>{formatDate(item.createdAt)}</td>
                    </tr>
                  ))}

                  {userHistory.withdrawals.length === 0 && (
                    <tr>
                      <td>No withdrawals found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Redemptions */}
            <h3 style={{ marginTop: 25 }}>Redemptions</h3>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", textAlign: "left" }}>
                <tbody>
                  {userHistory.redemptions.map((item) => (
                    <tr key={item._id}>
                      <td>{item.rewardTitle || "Reward"}</td>
                      <td>{formatVE(item.pointsSpent)}</td>
                      <td>{item.status}</td>
                      <td>{formatDate(item.createdAt)}</td>
                    </tr>
                  ))}

                  {userHistory.redemptions.length === 0 && (
                    <tr>
                      <td>No redemptions found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

      </main>

      <footer style={{
        textAlign: "center",
        padding: 25,
        color: "#77847d",
      }}>
        © 2026 VELoop Rewards. All rights reserved.
      </footer>
    </div>
  );
}

export default AdminDashboard;
