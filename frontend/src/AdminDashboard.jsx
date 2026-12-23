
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
    borderRadius: "14px",
    padding: "20px",
  };

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "-";

  const formatVE = (amount) =>
    `${Number(amount ?? 0).toLocaleString("en-IN")} VEs`;

  const getStatusClass = (status) => {
    const value = String(status || "").toUpperCase();

    if (value === "APPROVED") return "status-approved";
    if (value === "REJECTED") return "status-rejected";
    if (value === "PENDING") return "status-pending";
    if (value === "PROCESSING") return "status-processing";
    if (value === "CANCELLED") return "status-cancelled";

    return "status-default";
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

  // Fetch withdrawals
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

  // Load dashboard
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
         "Enter a demo transaction reference for this academic project. No real UPI payment is made:"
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

      const confirmed = window.confirm(
        "Confirm demo approval. This records the withdrawal as approved for demonstration only; no money is transferred."
      );

      if (!confirmed) return;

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

  // Open user details
  const openUser = async (userId) => {
    setError("");
    setActionMessage("");

    try {
      const [
        details,
        transactions,
        withdrawals,
        redemptions,
      ] = await Promise.all([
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

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? "block" : "unblock"
      } ${selected.name}?`
    );

    if (!confirmed) return;

    setError("");
    setActionMessage("");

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

  // Credit or debit wallet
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

    setError("");
    setActionMessage("");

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

  const statCards = [
    {
      label: "Total Users",
      value: stats.totalUsers,
      icon: "👥",
    },
    {
      label: "Total Withdrawals",
      value: stats.totalWithdrawals,
      icon: "💸",
    },
    {
      label: "Pending Withdrawals",
      value: stats.pendingWithdrawals,
      icon: "⏳",
    },
    {
      label: "Approved Withdrawals",
      value: stats.approvedWithdrawals,
      icon: "✓",
    },
    {
      label: "Rejected Withdrawals",
      value: stats.rejectedWithdrawals,
      icon: "↗",
    },
    {
      label: "Total Redemptions",
      value: stats.totalRedemptions,
      icon: "🎁",
    },
    {
      label: "VEs Credited",
      value: stats.totalVEsCredited,
      icon: "＋",
    },
    {
      label: "VEs Debited",
      value: stats.totalVEsDebited,
      icon: "−",
    },
  ];

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="admin-spinner"></div>
        <p>Loading VELoop Admin Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">

      {/* Navigation */}
      <nav className="admin-nav">
        <div className="admin-brand">
          <div className="admin-brand-icon">V</div>
          <div>
            <h2>VELoop Rewards</h2>
            <span>Administration Panel</span>
          </div>
        </div>

        <div className="admin-nav-right">
          <div className="admin-user-info">
            <div className="admin-avatar">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </div>
            <span>{user?.name || "Admin"}</span>
          </div>

          <button className="admin-logout" onClick={onLogout}>
            Logout
          </button>
        </div>
      </nav>

      <main className="admin-main">

        {/* Page heading */}
        <div className="admin-page-heading">
          <div>
            <span className="admin-eyebrow">
              ADMINISTRATION
            </span>
            <h1>Dashboard Overview</h1>
            <p>
              Manage users, wallets, withdrawals and reward activity.
            </p>
          </div>

          <button
            className="admin-refresh"
            onClick={loadDashboard}
          >
            ↻ Refresh Dashboard
          </button>
        </div>

        {/* Messages */}
        {error && (
          <div className="admin-alert admin-error">
            <strong>!</strong>
            <span>{error}</span>
            <button onClick={() => setError("")}>×</button>
          </div>
        )}

        {actionMessage && (
          <div className="admin-alert admin-success">
            <strong>✓</strong>
            <span>{actionMessage}</span>
            <button onClick={() => setActionMessage("")}>×</button>
          </div>
        )}

        {/* Statistics */}
        <section className="admin-section">
          <div className="admin-section-heading">
            <div>
              <h2>Platform Statistics</h2>
              <p>Current overview of VELoop activity.</p>
            </div>
          </div>

          <div className="admin-stats-grid">
            {statCards.map((card) => (
              <div className="admin-stat-card" key={card.label}>
                <div className="admin-stat-top">
                  <span>{card.label}</span>
                  <div className="admin-stat-icon">
                    {card.icon}
                  </div>
                </div>

                <h3>
                  {Number(card.value ?? 0).toLocaleString("en-IN")}
                </h3>
              </div>
            ))}
          </div>
        </section>

        {/* Withdrawal Management */}
        <section className="admin-panel withdrawal-panel">
          <div className="admin-section-heading">
            <div>
              <h2>Withdrawal Management</h2>
              <p>
                Review payout requests and maintain transaction records.
              </p>
            </div>

            <button
              className="admin-refresh"
              onClick={fetchWithdrawals}
              disabled={withdrawalLoading}
            >
              {withdrawalLoading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          <div className="admin-demo-note">
            <strong>Demo information:</strong> Historical testing
            transactions may appear in this table. Approved records
            indicate an admin-recorded payout and reference; they do
            not independently verify a bank transfer.
          </div>

          {withdrawalLoading ? (
            <div className="admin-empty">
              Loading withdrawals...
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Required VEs</th>
                    <th>Payout Details</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Transaction Reference</th>
                    <th>Review Note</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {withdrawals.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <div className="admin-table-user">
                          <strong>
                            {item.userId?.name || "Unknown"}
                          </strong>
                          <span>
                            {item.userId?.email || "-"}
                          </span>
                        </div>
                      </td>

                      <td>{item.method || "-"}</td>

                      <td>
                        <strong>
                          {item.currencyAmount ??
                            item.payoutAmount ??
                            0}{" "}
                          {item.currency || ""}
                        </strong>
                      </td>

                      <td>{formatVE(item.requiredVEs)}</td>

                      <td>
                        {item.payoutDetails?.upiId ||
                          item.payoutDetails?.accountNumber ||
                          "-"}
                      </td>

                      <td>
                        <span
                          className={`admin-status ${getStatusClass(
                            item.status
                          )}`}
                        >
                          {item.status || "UNKNOWN"}
                        </span>
                      </td>

                      <td>{formatDate(item.createdAt)}</td>

                      <td className="admin-reference">
                        {item.transactionReference || "-"}
                      </td>

                      <td>{item.reviewNote || "-"}</td>

                      <td>
                        {String(item.status || "")
                          .trim()
                          .toUpperCase() === "PENDING" ? (
                          <div className="admin-action-group">
                            <button
                              className="admin-btn approve-btn"
                              onClick={() =>
                                reviewWithdrawal(item._id, "approve")
                              }
                            >
                              Approve
                            </button>

                            <button
                              className="admin-btn reject-btn"
                              onClick={() =>
                                reviewWithdrawal(item._id, "reject")
                              }
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="admin-muted">Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {withdrawals.length === 0 && (
                    <tr>
                      <td colSpan="10">
                        <div className="admin-empty">
                          No withdrawals found.
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* User Management */}
        <section className="admin-panel user-panel">
          <div className="admin-section-heading">
            <div>
              <h2>User Management</h2>
              <p>
                View accounts, manage wallet balances and control access.
              </p>
            </div>
          </div>

          <div className="admin-search-wrapper">
            <span>⌕</span>
            <input
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search users by name or email..."
            />
          </div>

          <div className="admin-table-wrapper">
            <table className="admin-table user-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Wallet Balance</th>
                  <th>Account Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.name}</strong>
                    </td>

                    <td>{item.email}</td>

                    <td>
                      <strong className="admin-wallet-value">
                        {formatVE(item.walletBalance)}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`admin-status ${
                          item.isBlocked
                            ? "status-rejected"
                            : "status-approved"
                        }`}
                      >
                        {item.isBlocked ? "Blocked" : "Active"}
                      </span>
                    </td>

                    <td>
                      <div className="admin-user-actions">
                        <button
                          className="admin-btn view-btn"
                          onClick={() => openUser(item._id)}
                        >
                          View
                        </button>

                        <button
                          className={`admin-btn ${
                            item.isBlocked
                              ? "credit-btn"
                              : "block-btn"
                          }`}
                          onClick={() => updateBlockStatus(item)}
                        >
                          {item.isBlocked ? "Unblock" : "Block"}
                        </button>

                        <button
                          className="admin-btn credit-btn"
                          onClick={() => adjustWallet(item, "CREDIT")}
                        >
                          + Credit
                        </button>

                        <button
                          className="admin-btn debit-btn"
                          onClick={() => adjustWallet(item, "DEBIT")}
                        >
                          − Debit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {users.length === 0 && (
                  <tr>
                    <td colSpan="5">
                      <div className="admin-empty">
                        No users found.
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="admin-pagination">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              ← Previous
            </button>

            <span>
              Page {pagination.currentPage || 1} of{" "}
              {pagination.totalPages || 1}
            </span>

            <button
              disabled={page >= (pagination.totalPages || 1)}
              onClick={() => setPage(page + 1)}
            >
              Next →
            </button>
          </div>
        </section>

        {/* Individual User Details */}
        {selectedUser && (
          <section className="admin-panel user-details-panel">
            <div className="admin-section-heading">
              <div>
                <h2>User Details</h2>
                <p>Account information and activity history.</p>
              </div>

              <button
                className="admin-refresh"
                onClick={() => setSelectedUser(null)}
              >
                Close ×
              </button>
            </div>

            <div className="admin-profile-card">
              <div className="admin-profile-avatar">
                {(selectedUser.name || "U")
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div>
                <h3>{selectedUser.name}</h3>
                <p>{selectedUser.email}</p>
              </div>
            </div>

            <div className="admin-user-summary">
              <div>
                <span>Wallet Balance</span>
                <strong>
                  {formatVE(selectedUser.walletBalance)}
                </strong>
              </div>

              <div>
                <span>Account Status</span>
                <strong>
                  {selectedUser.isBlocked ? "Blocked" : "Active"}
                </strong>
              </div>
            </div>

            {/* Transactions */}
            <div className="admin-history-section">
              <h3>Transaction History</h3>

              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Amount</th>
                      <th>Description</th>
                      <th>Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {userHistory.transactions.map((item) => (
                      <tr key={item._id}>
                        <td>{item.type || "-"}</td>
                        <td>{formatVE(item.amount)}</td>
                        <td>{item.description || "-"}</td>
                        <td>{formatDate(item.createdAt)}</td>
                      </tr>
                    ))}

                    {userHistory.transactions.length === 0 && (
                      <tr>
                        <td colSpan="4">
                          No transactions found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Withdrawals */}
            <div className="admin-history-section">
              <h3>Withdrawal History</h3>

              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Required VEs</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {userHistory.withdrawals.map((item) => (
                      <tr key={item._id}>
                        <td>
                          {formatVE(
                            item.requiredVEs ?? item.amount
                          )}
                        </td>
                        <td>
                          <span
                            className={`admin-status ${getStatusClass(
                              item.status
                            )}`}
                          >
                            {item.status || "-"}
                          </span>
                        </td>
                        <td>{formatDate(item.createdAt)}</td>
                      </tr>
                    ))}

                    {userHistory.withdrawals.length === 0 && (
                      <tr>
                        <td colSpan="3">
                          No withdrawals found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Redemptions */}
            <div className="admin-history-section">
              <h3>Redemption History</h3>

              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Reward</th>
                      <th>Points Spent</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {userHistory.redemptions.map((item) => (
                      <tr key={item._id}>
                        <td>{item.rewardTitle || "Reward"}</td>
                        <td>{formatVE(item.pointsSpent)}</td>
                        <td>{item.status || "-"}</td>
                        <td>{formatDate(item.createdAt)}</td>
                      </tr>
                    ))}

                    {userHistory.redemptions.length === 0 && (
                      <tr>
                        <td colSpan="4">
                          No redemptions found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="admin-footer">
        <strong>VELoop Rewards</strong>
        <span>© 2026 VELoop Rewards. All rights reserved.</span>
      </footer>
    </div>
  );
}

export default AdminDashboard;
