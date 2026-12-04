import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Sparkles, Laugh, RotateCw, Terminal, Copy, Check, WandSparkles, Mail, Users, CreditCard, Plus, Search } from "lucide-react";
import "./styles.css";

const API_URL = "http://localhost:8080/api/jokes";
const SUBSCRIPTION_API_URL = "http://localhost:8080/api/subscriptions";
const SUBSCRIPTION_VERIFY_API_URL = "http://localhost:8080/api/subscribers/verify";
const ADMIN_API_URL = "http://localhost:8080/api/admin";

function AdminPage() {
  const [token, setToken] = useState(() => sessionStorage.getItem("adminToken") || "");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [currentUsername, setCurrentUsername] = useState(() => sessionStorage.getItem("adminUsername") || "");
  const [users, setUsers] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [jokes, setJokes] = useState([]);
  const [activeEntity, setActiveEntity] = useState("users");
  const [subscriptionPage, setSubscriptionPage] = useState({ number: 0, totalPages: 0, totalElements: 0 });
  const [jokePage, setJokePage] = useState({ number: 0, totalPages: 0, totalElements: 0 });
  const [deletingJokeId, setDeletingJokeId] = useState(null);
  const [subscriptionEmail, setSubscriptionEmail] = useState("");
  const [subscriptionSearch, setSubscriptionSearch] = useState("");
  const [editingSubscriptionId, setEditingSubscriptionId] = useState(null);
  const [editSubscriptionEmail, setEditSubscriptionEmail] = useState("");
  const [editSubscriptionVerified, setEditSubscriptionVerified] = useState(false);
  const [savingSubscriptionId, setSavingSubscriptionId] = useState(null);
  const [deletingSubscriptionId, setDeletingSubscriptionId] = useState(null);
  const [creatingSubscription, setCreatingSubscription] = useState(false);
  const [sessionReady, setSessionReady] = useState(() => !sessionStorage.getItem("adminToken"));
  const [loggingIn, setLoggingIn] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingUserId, setSavingUserId] = useState(null);
  const [deletingUserId, setDeletingUserId] = useState(null);
  const [editingUserId, setEditingUserId] = useState(null);
  const [editUsername, setEditUsername] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [adminError, setAdminError] = useState("");

  function clearSession() {
    sessionStorage.removeItem("adminToken");
    sessionStorage.removeItem("adminUsername");
    setToken("");
    setCurrentUsername("");
    setUsers([]);
    setSubscriptions([]);
    setJokes([]);
  }

  async function loadJokes(jwt, page = jokePage.number) {
    setLoadingUsers(true);
    setAdminError("");
    try {
      const response = await fetch(`${ADMIN_API_URL}/jokes?page=${page}&size=20&sort=id,desc`, {
        headers: { Accept: "application/json", Authorization: `Bearer ${jwt}` },
      });
      const body = await response.text();
      let data;
      try { data = body ? JSON.parse(body) : null; } catch { data = null; }
      if (!response.ok) {
        if (response.status === 401) { clearSession(); throw new Error("Your admin session is invalid or has expired. Please log in again."); }
        throw new Error(data?.error ?? data?.message ?? `Could not load jokes (HTTP ${response.status}).`);
      }
      setJokes(Array.isArray(data) ? data : (data?.content ?? []));
      setJokePage({ number: data?.number ?? page, totalPages: data?.totalPages ?? 1, totalElements: data?.totalElements ?? (data?.content?.length ?? 0) });
    } catch (err) {
      setAdminError(err instanceof TypeError ? "Couldn't reach the admin service. Check that the backend is running and allows requests from this page." : err.message || "Could not load jokes.");
    } finally { setLoadingUsers(false); }
  }

  async function deleteJoke(joke) {
    const text = joke.joke ?? joke.content ?? joke.text ?? "this joke";
    if (!window.confirm(`Delete this joke?\n\n“${text}”\n\nThis cannot be undone.`)) return;
    setDeletingJokeId(joke.id);
    setAdminError("");
    try {
      const response = await fetch(`${ADMIN_API_URL}/jokes/${joke.id}`, { method: "DELETE", headers: { Accept: "application/json", Authorization: `Bearer ${token}` } });
      if (!response.ok) {
        const body = await response.text(); let data;
        try { data = body ? JSON.parse(body) : null; } catch { data = null; }
        throw new Error(data?.error ?? data?.message ?? `Could not delete joke (HTTP ${response.status}).`);
      }
      const nextPage = jokes.length === 1 && jokePage.number > 0 ? jokePage.number - 1 : jokePage.number;
      await loadJokes(token, nextPage);
    } catch (err) { setAdminError(err instanceof TypeError ? "Couldn't reach the admin service. Check the backend connection and try again." : err.message || "Could not delete joke."); }
    finally { setDeletingJokeId(null); }
  }

  async function loadSubscriptions(jwt, page = subscriptionPage.number) {
    setLoadingUsers(true);
    setAdminError("");
    try {
      const response = await fetch(`${ADMIN_API_URL}/subscriptions?page=${page}&size=10&sort=id,desc`, {
        headers: { Accept: "application/json", Authorization: `Bearer ${jwt}` },
      });
      const body = await response.text();
      let data;
      try { data = body ? JSON.parse(body) : null; } catch { data = null; }
      if (!response.ok) {
        if (response.status === 401) { clearSession(); throw new Error("Your admin session is invalid or has expired. Please log in again."); }
        throw new Error(data?.error ?? data?.message ?? `Could not load subscriptions (HTTP ${response.status}).`);
      }
      setSubscriptions(Array.isArray(data) ? data : (data?.content ?? []));
      setSubscriptionPage({ number: data?.number ?? page, totalPages: data?.totalPages ?? 1, totalElements: data?.totalElements ?? (data?.content?.length ?? 0) });
    } catch (err) {
      setAdminError(err instanceof TypeError ? "Couldn't reach the admin service. Check that the backend is running and allows requests from this page." : err.message || "Could not load subscriptions.");
    } finally { setLoadingUsers(false); }
  }

  async function loadUsers(jwt) {
    setLoadingUsers(true);
    setAdminError("");

    try {
      const response = await fetch(`${ADMIN_API_URL}/users`, {
        headers: { Accept: "application/json", Authorization: `Bearer ${jwt}` },
      });
      const body = await response.text();
      let data;
      try { data = body ? JSON.parse(body) : null; } catch { data = null; }

      if (!response.ok) {
        if (response.status === 401) {
          clearSession();
          throw new Error("Your admin session is invalid or has expired. Please log in again.");
        }
        throw new Error(data?.error ?? data?.message ?? `Could not load users (HTTP ${response.status}).`);
      }

      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setAdminError(err instanceof TypeError
        ? "Couldn't reach the admin service. Check that the backend is running and allows requests from this page."
        : err.message || "Could not load admin users.");
    } finally {
      setLoadingUsers(false);
    }
  }

  useEffect(() => {
    if (!token) {
      setSessionReady(true);
      return;
    }
    Promise.all([
      loadUsers(token),
      loadSubscriptions(token, 0),
      loadJokes(token, 0),
    ]).finally(() => setSessionReady(true));
  }, []);

  async function login(event) {
    event.preventDefault();
    setLoggingIn(true);
    setAdminError("");

    try {
      const response = await fetch(`${ADMIN_API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const body = await response.text();
      let data;
      try { data = body ? JSON.parse(body) : null; } catch { data = null; }

      if (!response.ok) {
        throw new Error(data?.error ?? data?.message ?? `Login failed (HTTP ${response.status}).`);
      }
      if (!data?.token) throw new Error("The admin service did not return an access token.");

      sessionStorage.setItem("adminToken", data.token);
      sessionStorage.setItem("adminUsername", username.trim());
      setToken(data.token);
      setCurrentUsername(username.trim());
      setPassword("");
      await Promise.all([
        loadUsers(data.token),
        loadSubscriptions(data.token, 0),
        loadJokes(data.token, 0),
      ]);
    } catch (err) {
      setAdminError(err instanceof TypeError
        ? "Couldn't reach the admin service. Check that the backend is running and allows requests from this page."
        : err.message || "Login failed. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function logout() {
    setAdminError("");
    try {
      const response = await fetch(`${ADMIN_API_URL}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });
      if (!response.ok) {
        if (response.status === 401) {
          clearSession();
          setAdminError("Your session had already expired. Please sign in again.");
          return;
        }
        throw new Error(`Logout failed (HTTP ${response.status}).`);
      }
      clearSession();
    } catch (err) {
      setAdminError(err instanceof TypeError
        ? "Couldn't reach the admin service, so the token could not be invalidated. Please try again."
        : err.message || "Logout failed. Please try again.");
    }
  }

  function beginEdit(user) {
    setEditingUserId(user.id);
    setEditUsername(user.username);
    setEditPassword("");
    setAdminError("");
  }

  function beginSubscriptionEdit(subscription) {
    setEditingSubscriptionId(subscription.id);
    setEditSubscriptionEmail(subscription.email);
    setEditSubscriptionVerified(Boolean(subscription.verified));
    setAdminError("");
  }

  async function saveSubscription(subscription) {
    setSavingSubscriptionId(subscription.id);
    setAdminError("");
    try {
      const response = await fetch(`${ADMIN_API_URL}/subscriptions/${subscription.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email: editSubscriptionEmail.trim(), verified: editSubscriptionVerified }),
      });
      const body = await response.text(); let data;
      try { data = body ? JSON.parse(body) : null; } catch { data = null; }
      if (!response.ok) throw new Error(data?.error ?? data?.message ?? `Could not update subscription (HTTP ${response.status}).`);
      setEditingSubscriptionId(null); await loadSubscriptions(token);
    } catch (err) { setAdminError(err instanceof TypeError ? "Couldn't reach the admin service. Check the backend connection and try again." : err.message || "Could not update subscription."); }
    finally { setSavingSubscriptionId(null); }
  }

  async function deleteSubscription(subscription) {
    if (!window.confirm(`Delete subscription for “${subscription.email}”? This cannot be undone.`)) return;
    setDeletingSubscriptionId(subscription.id); setAdminError("");
    try {
      const response = await fetch(`${ADMIN_API_URL}/subscriptions/${subscription.id}`, { method: "DELETE", headers: { Accept: "application/json", Authorization: `Bearer ${token}` } });
      if (!response.ok) { const body = await response.text(); let data; try { data = body ? JSON.parse(body) : null; } catch { data = null; } throw new Error(data?.error ?? data?.message ?? `Could not delete subscription (HTTP ${response.status}).`); }
      await loadSubscriptions(token);
    } catch (err) { setAdminError(err instanceof TypeError ? "Couldn't reach the admin service. Check the backend connection and try again." : err.message || "Could not delete subscription."); }
    finally { setDeletingSubscriptionId(null); }
  }

  async function createSubscription(event) {
    event.preventDefault(); setCreatingSubscription(true); setAdminError("");
    try {
      const response = await fetch(`${ADMIN_API_URL}/subscriptions`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ email: subscriptionEmail.trim() }) });
      const body = await response.text(); let data; try { data = body ? JSON.parse(body) : null; } catch { data = null; }
      if (!response.ok) throw new Error(data?.error ?? data?.message ?? `Could not create subscription (HTTP ${response.status}).`);
      setSubscriptionEmail(""); setSubscriptionPage((current) => ({ ...current, number: 0 })); await loadSubscriptions(token, 0);
    } catch (err) { setAdminError(err instanceof TypeError ? "Couldn't reach the admin service. Check the backend connection and try again." : err.message || "Could not create subscription."); }
    finally { setCreatingSubscription(false); }
  }

  async function saveUser(user) {
    setSavingUserId(user.id);
    setAdminError("");
    try {
      const response = await fetch(`${ADMIN_API_URL}/users/${user.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ username: editUsername.trim(), password: editPassword || null }),
      });
      const body = await response.text();
      let data;
      try { data = body ? JSON.parse(body) : null; } catch { data = null; }
      if (!response.ok) throw new Error(data?.error ?? data?.message ?? `Could not update user (HTTP ${response.status}).`);

      setEditingUserId(null);
      setEditPassword("");
      if (user.username === currentUsername) {
        clearSession();
        setAdminError("Your account was updated. Sign in again to continue.");
      } else {
        await loadUsers(token);
      }
    } catch (err) {
      setAdminError(err instanceof TypeError
        ? "Couldn't reach the admin service. Check the backend connection and try again."
        : err.message || "Could not update admin user.");
    } finally {
      setSavingUserId(null);
    }
  }

  async function deleteUser(user) {
    if (!window.confirm(`Delete admin user “${user.username}”? This cannot be undone.`)) return;
    setDeletingUserId(user.id);
    setAdminError("");
    try {
      const response = await fetch(`${ADMIN_API_URL}/users/${user.id}`, {
        method: "DELETE",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const body = await response.text();
        let data;
        try { data = body ? JSON.parse(body) : null; } catch { data = null; }
        throw new Error(data?.error ?? data?.message ?? `Could not delete user (HTTP ${response.status}).`);
      }

      if (user.username === currentUsername) {
        clearSession();
        setAdminError("Your account was deleted. Sign in with another admin account.");
      } else {
        await loadUsers(token);
      }
    } catch (err) {
      setAdminError(err instanceof TypeError
        ? "Couldn't reach the admin service. Check the backend connection and try again."
        : err.message || "Could not delete admin user.");
    } finally {
      setDeletingUserId(null);
    }
  }

  async function createUser(event) {
    event.preventDefault();
    setCreatingUser(true);
    setAdminError("");
    try {
      const response = await fetch(`${ADMIN_API_URL}/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ username: newUsername.trim(), password: newPassword }),
      });
      const body = await response.text();
      let data;
      try { data = body ? JSON.parse(body) : null; } catch { data = null; }
      if (!response.ok) throw new Error(data?.error ?? data?.message ?? `Could not create user (HTTP ${response.status}).`);

      setNewUsername("");
      setNewPassword("");
      await loadUsers(token);
    } catch (err) {
      setAdminError(err instanceof TypeError
        ? "Couldn't reach the admin service. Check the backend connection and try again."
        : err.message || "Could not create admin user.");
    } finally {
      setCreatingUser(false);
    }
  }

  return (
    <section className="hero admin-page">
      <div className="eyebrow"><Terminal size={14} /> ADMIN AREA</div>
      <h1>Admin <span>access.</span></h1>
      <p className="subtitle">Sign in to view the registered admin users.</p>

      {!token ? (
        <section className="admin-card" aria-labelledby="admin-login-title">
          <div className="admin-card-heading">
            <span className="admin-icon"><Terminal size={19} /></span>
            <div>
              <span className="mini-label">RESTRICTED AREA</span>
              <h2 id="admin-login-title">Admin login</h2>
            </div>
          </div>
          <form className="admin-form" onSubmit={login}>
            <label htmlFor="admin-username">USERNAME</label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              required
              maxLength={100}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={loggingIn}
            />
            <label htmlFor="admin-password">PASSWORD</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={loggingIn}
            />
            <button className="subscribe-button admin-submit" type="submit" disabled={loggingIn}>
              {loggingIn ? <><RotateCw className="spin" size={16} /> Signing in...</> : "Sign in"}
            </button>
          </form>
          {adminError && <p className="admin-message failure" role="alert">{adminError}</p>}
        </section>
      ) : !sessionReady ? (
        <section className="admin-card" role="status"><p className="admin-empty">Restoring your admin session...</p></section>
      ) : (
        <section className="admin-workspace" aria-label="Administration workspace">
          <aside className="admin-sidebar" aria-label="Admin entities">
            <span className="mini-label">WORKSPACE</span>
            <p className="admin-sidebar-title">Manage</p>
            <button className={`entity-nav-item ${activeEntity === "users" ? "active" : ""}`} type="button" onClick={() => { setActiveEntity("users"); loadUsers(token); }}><Users size={16} /> Admin users <span>{users.length}</span></button>
            <button className={`entity-nav-item ${activeEntity === "subscriptions" ? "active" : ""}`} type="button" onClick={() => { setActiveEntity("subscriptions"); loadSubscriptions(token, 0); }}><CreditCard size={16} /> Subscriptions <span>{subscriptionPage.totalElements || subscriptions.length}</span></button>
            <button className={`entity-nav-item ${activeEntity === "jokes" ? "active" : ""}`} type="button" onClick={() => { setActiveEntity("jokes"); loadJokes(token, 0); }}><Laugh size={16} /> Jokes <span>{jokePage.totalElements || jokes.length}</span></button>
            <div className="sidebar-future"><span className="mini-label">MORE ENTITIES</span><p>New management screens will appear here.</p></div>
          </aside>
          <section className="admin-card users-card" aria-labelledby="admin-users-title">
          <div className="users-heading">
            <div>
              <span className="mini-label">ADMINISTRATION / {activeEntity.toUpperCase()}</span>
              <h2 id="admin-users-title">{activeEntity === "users" ? "Admin users" : activeEntity === "subscriptions" ? "Subscriptions" : "Jokes"}</h2>
            </div>
            <div className="users-actions">
              <button className="admin-secondary-button" type="button" onClick={() => activeEntity === "users" ? loadUsers(token) : activeEntity === "subscriptions" ? loadSubscriptions(token) : loadJokes(token)} disabled={loadingUsers}>
                {loadingUsers ? <RotateCw className="spin" size={15} /> : <RotateCw size={15} />} Refresh
              </button>
              <button className="admin-secondary-button" type="button" onClick={logout}>Log out</button>
            </div>
          </div>
          {adminError && <p className="admin-message failure" role="alert">{adminError}</p>}
          {activeEntity === "users" && loadingUsers && users.length === 0 ? (
            <p className="admin-empty" role="status">Loading users...</p>
          ) : activeEntity === "users" && users.length === 0 ? (
            <p className="admin-empty">No admin users found.</p>
          ) : activeEntity === "users" ? (
            <div className="users-table-wrap">
              <table className="users-table">
                <thead><tr><th>Admin user</th><th>Created</th><th>Last updated</th><th>Actions</th></tr></thead>
                <tbody>{users.map((user) => (
                  <tr key={user.id ?? user.username}>
                    <td>
                      {editingUserId === user.id ? (
                        <div className="user-edit-fields">
                          <input aria-label={`Username for ${user.username}`} value={editUsername} onChange={(event) => setEditUsername(event.target.value)} maxLength={100} />
                          <input aria-label={`New password for ${user.username}`} type="password" value={editPassword} onChange={(event) => setEditPassword(event.target.value)} placeholder="New password (optional)" autoComplete="new-password" />
                        </div>
                      ) : <>{user.username}{user.username === currentUsername && <span className="current-user-badge">You</span>}</>}
                    </td>
                    <td>{user.createdAt ? new Date(user.createdAt).toLocaleString() : "—"}</td>
                    <td>{user.updatedAt ? new Date(user.updatedAt).toLocaleString() : "—"}</td>
                    <td className="user-actions-cell">
                      {editingUserId === user.id ? (
                        <>
                          <button className="row-action-button" type="button" onClick={() => saveUser(user)} disabled={savingUserId === user.id || !editUsername.trim() || (editPassword.length > 0 && editPassword.length < 12)}>
                            {savingUserId === user.id ? "Saving..." : "Save"}
                          </button>
                          <button className="row-action-button muted" type="button" onClick={() => setEditingUserId(null)} disabled={savingUserId === user.id}>Cancel</button>
                        </>
                      ) : (
                        <>
                          <button className="row-action-button" type="button" onClick={() => beginEdit(user)} disabled={deletingUserId === user.id}>Edit</button>
                          <button className="row-action-button danger" type="button" onClick={() => deleteUser(user)} disabled={deletingUserId === user.id}>{deletingUserId === user.id ? "Deleting..." : "Delete"}</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : null}
          {activeEntity === "jokes" && <>
            <div className="subscription-toolbar"><p>{jokePage.totalElements} {jokePage.totalElements === 1 ? "joke" : "jokes"} in your collection · 20 per page</p></div>
            {loadingUsers && jokes.length === 0 ? <p className="admin-empty" role="status">Loading jokes...</p> : jokes.length === 0 ? <p className="admin-empty">No jokes found.</p> : <div className="users-table-wrap"><table className="users-table jokes-table"><thead><tr><th>Joke</th><th>Prompt</th><th>Created</th><th>Actions</th></tr></thead><tbody>{jokes.map((item) => <tr key={item.id}><td className="joke-cell">{item.joke ?? item.content ?? item.text ?? "—"}</td><td>{item.prompt ?? "—"}</td><td>{item.createdAt ? new Date(item.createdAt).toLocaleString() : "—"}</td><td className="user-actions-cell"><button className="row-action-button danger" type="button" onClick={() => deleteJoke(item)} disabled={deletingJokeId === item.id}>{deletingJokeId === item.id ? "Deleting..." : "Delete"}</button></td></tr>)}</tbody></table></div>}
            {jokePage.totalPages > 1 && <div className="pagination"><span>Page {jokePage.number + 1} of {jokePage.totalPages}</span><div><button className="admin-secondary-button" type="button" disabled={loadingUsers || jokePage.number <= 0} onClick={() => loadJokes(token, jokePage.number - 1)}>Previous</button><button className="admin-secondary-button" type="button" disabled={loadingUsers || jokePage.number + 1 >= jokePage.totalPages} onClick={() => loadJokes(token, jokePage.number + 1)}>Next</button></div></div>}
          </>}
          {activeEntity === "subscriptions" && <>
            <div className="subscription-toolbar">
              <p>{subscriptionPage.totalElements} {subscriptionPage.totalElements === 1 ? "subscriber" : "subscribers"} in your audience</p>
              <label className="subscription-search"><Search size={15} /><input type="search" placeholder="Filter this page" value={subscriptionSearch} onChange={(event) => setSubscriptionSearch(event.target.value)} /></label>
            </div>
            {loadingUsers && subscriptions.length === 0 ? <p className="admin-empty" role="status">Loading subscriptions...</p> : subscriptions.length === 0 ? <p className="admin-empty">No subscriptions found.</p> : <div className="users-table-wrap"><table className="users-table"><thead><tr><th>Email address</th><th>Status</th><th>Actions</th></tr></thead><tbody>{subscriptions.filter((item) => item.email?.toLowerCase().includes(subscriptionSearch.trim().toLowerCase())).map((item) => <tr key={item.id}>
              <td>{editingSubscriptionId === item.id ? <input className="inline-edit-input" aria-label="Subscription email" type="email" value={editSubscriptionEmail} onChange={(event) => setEditSubscriptionEmail(event.target.value)} /> : item.email}</td>
              <td>{editingSubscriptionId === item.id ? <label className="verified-toggle"><input type="checkbox" checked={editSubscriptionVerified} onChange={(event) => setEditSubscriptionVerified(event.target.checked)} /> Verified</label> : <span className={`status-pill ${item.verified ? "verified" : "pending"}`}><span />{item.verified ? "Verified" : "Pending"}</span>}</td>
              <td className="user-actions-cell">{editingSubscriptionId === item.id ? <><button className="row-action-button" type="button" onClick={() => saveSubscription(item)} disabled={savingSubscriptionId === item.id || !editSubscriptionEmail.trim()}>{savingSubscriptionId === item.id ? "Saving..." : "Save"}</button><button className="row-action-button muted" type="button" onClick={() => setEditingSubscriptionId(null)} disabled={savingSubscriptionId === item.id}>Cancel</button></> : <><button className="row-action-button" type="button" onClick={() => beginSubscriptionEdit(item)} disabled={deletingSubscriptionId === item.id}>Edit</button><button className="row-action-button danger" type="button" onClick={() => deleteSubscription(item)} disabled={deletingSubscriptionId === item.id}>{deletingSubscriptionId === item.id ? "Deleting..." : "Delete"}</button></>}</td>
            </tr>)}</tbody></table></div>}
            {subscriptionPage.totalPages > 1 && <div className="pagination"><span>Page {subscriptionPage.number + 1} of {subscriptionPage.totalPages}</span><div><button className="admin-secondary-button" type="button" disabled={loadingUsers || subscriptionPage.number <= 0} onClick={() => loadSubscriptions(token, subscriptionPage.number - 1)}>Previous</button><button className="admin-secondary-button" type="button" disabled={loadingUsers || subscriptionPage.number + 1 >= subscriptionPage.totalPages} onClick={() => loadSubscriptions(token, subscriptionPage.number + 1)}>Next</button></div></div>}
            <form className="create-user-form" onSubmit={createSubscription}><div className="create-user-heading"><span className="mini-label">AUDIENCE MANAGEMENT</span><h3>Add subscription</h3></div><div className="create-user-fields subscription-create-fields"><label><span>EMAIL ADDRESS</span><input type="email" required maxLength={254} value={subscriptionEmail} onChange={(event) => setSubscriptionEmail(event.target.value)} disabled={creatingSubscription} /></label><button className="subscribe-button create-user-button" type="submit" disabled={creatingSubscription}>{creatingSubscription ? <><RotateCw className="spin" size={15} /> Adding...</> : <><Plus size={15} /> Add subscriber</>}</button></div></form>
          </>}
          {activeEntity === "users" && <form className="create-user-form" onSubmit={createUser}>
            <div className="create-user-heading">
              <span className="mini-label">ACCOUNT MANAGEMENT</span>
              <h3>Create admin user</h3>
            </div>
            <div className="create-user-fields">
              <label>
                <span>USERNAME</span>
                <input
                  type="text"
                  autoComplete="off"
                  required
                  minLength={3}
                  maxLength={100}
                  value={newUsername}
                  onChange={(event) => setNewUsername(event.target.value)}
                  disabled={creatingUser}
                />
              </label>
              <label>
                <span>PASSWORD</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={200}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  disabled={creatingUser}
                />
              </label>
              <button className="subscribe-button create-user-button" type="submit" disabled={creatingUser}>
                {creatingUser ? <><RotateCw className="spin" size={15} /> Creating...</> : "Create user"}
              </button>
            </div>
            <p className="create-user-hint">Passwords must be at least 12 characters.</p>
          </form>}
        </section>
        </section>
      )}
    </section>
  );
}

function App() {
  const isAdminPage = window.location.pathname.replace(/\/+$/, "") === "/admin";
  const [prompt, setPrompt] = useState("A kid friendly joke please");
  const [joke, setJoke] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subscriptionOutcome, setSubscriptionOutcome] = useState(null);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationStep, setVerificationStep] = useState(false);
  const [verifying, setVerifying] = useState(false);

  async function subscribe(event) {
    event.preventDefault();
    const normalizedEmail = email.trim();
    setSubscribing(true);
    setSubscriptionOutcome(null);

    try {
      const response = await fetch(SUBSCRIPTION_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json, text/plain, */*" },
        body: JSON.stringify({ email: normalizedEmail }),
      });
      const body = await response.text();
      let message = body;
      try {
        const data = JSON.parse(body);
        message = data.message ?? data.error ?? data.detail ?? body;
      } catch {
        // The service may return a plain-text response.
      }

      if (!response.ok) {
        throw new Error(message || `The subscription service returned HTTP ${response.status}.`);
      }

      setVerificationEmail(normalizedEmail);
      setVerificationCode("");
      setSubscriptionOutcome({ success: true, message: message || "We sent a verification code to your email." });
      setVerificationStep(true);
    } catch (err) {
      setSubscriptionOutcome({
        success: false,
        message: err instanceof TypeError
          ? "Couldn't reach the subscription service. Please try again when the service is available."
          : err.message || "We couldn't complete your subscription. Please try again.",
      });
    } finally {
      setSubscribing(false);
    }
  }

  async function verifySubscription(event) {
    event.preventDefault();
    setVerifying(true);
    setSubscriptionOutcome(null);

    try {
      const response = await fetch(SUBSCRIPTION_VERIFY_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json, text/plain, */*" },
        body: JSON.stringify({ email: verificationEmail.trim(), code: verificationCode }),
      });
      const body = await response.text();
      let message = body;
      try {
        const data = JSON.parse(body);
        message = data.message ?? data.error ?? data.detail ?? body;
      } catch {
        // The service may return a plain-text response.
      }

      if (!response.ok) {
        throw new Error(message || `The verification service returned HTTP ${response.status}.`);
      }

      setSubscriptionOutcome({ success: true, message: message || "Your email is verified. You're subscribed!" });
    } catch (err) {
      setSubscriptionOutcome({
        success: false,
        message: err instanceof TypeError
          ? "Couldn't reach the subscription service. Please try again when the service is available."
          : err.message || "We couldn't verify your email. Please try again.",
      });
    } finally {
      setVerifying(false);
    }
  }

  async function getJoke(event) {
    event.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      setError("Give Jack a topic first!");
      return;
    }

    setLoading(true);
    setError("");
    setJoke("");
    setCopied(false);

    try {
      const url = `${API_URL}?prompt=${encodeURIComponent(trimmedPrompt)}`;
      const response = await fetch(url, { method: "GET", headers: { Accept: "application/json, text/plain, */*" } });
      if (!response.ok) {
        throw new Error(`The joke service returned HTTP ${response.status}.`);
      }
      const contentType = response.headers.get("content-type") || "";
      // const data = contentType.includes("application/json") ? await response.json() : await response.text();
      // const result = typeof data === "string"
      //   ? data
      //   : data.joke ?? data.content ?? data.message ?? JSON.stringify(data, null, 2);
      // setJoke(result || "Jack's speechless. Try another prompt!");
      const data = await response.text();

      let result = data;

      try {
        const parsed = JSON.parse(data);

        if (typeof parsed === "string") {
          result = parsed;
        } else {
          result =
            parsed.joke ??
            parsed.content ??
            parsed.message ??
            JSON.stringify(parsed, null, 2);
        }
      } catch {
        // The response is plain text, not JSON.
        result = data;
      }

      setJoke(result || "Jack's speechless. Try another prompt!");
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Couldn't reach the joke service. Make sure your backend is running on localhost:8080 and allows requests from this page (CORS)."
          : err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyJoke() {
    try {
      await navigator.clipboard.writeText(joke);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("Copy isn't available in this browser context. You can select the joke and copy it manually.");
    }
  }

  return (
    <main className="page-shell">
      <div className="glow glow-one" aria-hidden="true" />
      <div className="glow glow-two" aria-hidden="true" />
      <header className="topbar">
        <a className="brand" href="/" aria-label="Jack the Joker home">
          <span className="brand-mark"><img src="/jack-the-joker-logo.png" alt="" /></span>
          <span>JACK <b>THE JOKER</b></span>
        </a>
        <div className="topbar-right">
          <span className="status"><span className="status-dot" /> YOUR DAILY DOSE OF FUN</span>
          <a className="admin-nav-link" href={isAdminPage ? "/" : "/admin"}>{isAdminPage ? "Back to site" : "Admin"}</a>
        </div>
      </header>

      {isAdminPage ? <AdminPage /> : verificationStep ? (
        <section className="hero verification-page">
          <div className="eyebrow"><Mail size={14} /> ONE QUICK CHECK</div>
          <h1>Check your <span>inbox.</span></h1>
          <p className="subtitle">Enter the six digit code we sent you to finish subscribing.</p>
          <section className="subscribe-card verification-card" aria-labelledby="verification-title">
            <div className="subscribe-icon"><Mail size={19} /></div>
            <div className="subscribe-copy">
              <span className="mini-label">VERIFY YOUR EMAIL</span>
              <h2 id="verification-title">Almost there!</h2>
              <p>Your jokes are just one code away.</p>
            </div>
            <form className="verification-form" onSubmit={verifySubscription}>
              <label htmlFor="verification-email">EMAIL ADDRESS</label>
              <input
                id="verification-email"
                type="email"
                autoComplete="email"
                required
                value={verificationEmail}
                onChange={(event) => setVerificationEmail(event.target.value)}
                disabled={verifying}
              />
              <label htmlFor="verification-code">6 DIGIT CODE</label>
              <input
                id="verification-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={verificationCode}
                onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                aria-describedby={subscriptionOutcome ? "subscription-outcome" : undefined}
                disabled={verifying}
              />
              <button className="subscribe-button verify-button" type="submit" disabled={verifying || verificationCode.length !== 6}>
                {verifying ? <><RotateCw className="spin" size={16} /> Verifying...</> : "Verify and subscribe"}
              </button>
            </form>
            {subscriptionOutcome && (
              <p id="subscription-outcome" className={`subscription-outcome ${subscriptionOutcome.success ? "success" : "failure"}`} role={subscriptionOutcome.success ? "status" : "alert"}>
                {subscriptionOutcome.success && <Check size={15} />}{subscriptionOutcome.message}
              </p>
            )}
            <button className="back-to-subscribe" type="button" onClick={() => { setVerificationStep(false); setSubscriptionOutcome(null); setEmail(verificationEmail); }}>
              ← Back
            </button>
          </section>
        </section>
      ) : <section className="hero">
        <div className="eyebrow"><Sparkles size={14} /> A LITTLE LAUGH GOES A LONG WAY</div>
        <h1>Jack the <span>Joker.</span></h1>
        <p className="subtitle">Got a topic? Jack's got a joke.<br className="mobile-break" /> Let's make your day a little funnier.</p>

        <div className="joker-card">
          <div className="card-topline">
            <div className="avatar-wrap">
              <img src="/jack-the-joker-logo.png" alt="Jack the Joker laughing face" className="joker-logo" />
            </div>
            <div className="card-intro">
              <span className="mini-label">MEET YOUR COMEDY SIDEKICK</span>
              <h2>What's the joke?</h2>
              <p>Tell Jack what you're in the mood for.</p>
            </div>
            <WandSparkles className="card-sparkle" size={26} />
          </div>

          <form onSubmit={getJoke}>
            <label htmlFor="prompt">YOUR JOKE PROMPT</label>
            <div className="input-wrap">
              <input
                id="prompt"
                type="text"
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="e.g. A joke about cats"
                maxLength={300}
              />
              <span className="input-emoji" aria-hidden="true">✦</span>
            </div>
            <div className="suggestions">
              <span>TRY:</span>
              {["Dad jokes", "Funny animals", "School"].map((suggestion) => (
                <button type="button" className="chip" key={suggestion} onClick={() => setPrompt(suggestion)}>{suggestion}</button>
              ))}
            </div>
            <button className="submit-button" type="submit" disabled={loading}>
              {loading ? <><RotateCw className="spin" size={18} /> Cooking up a laugh...</> : <><Sparkles size={18} /> Tell me a joke <span className="button-arrow">→</span></>}
            </button>
          </form>

          {error && <div className="message error-message" role="alert"><span>!</span><p>{error}</p></div>}
          {joke && (
            <section className="joke-result" aria-live="polite">
              <div className="result-heading"><span className="result-icon"><Laugh size={18} /></span><div><span className="mini-label">FRESH FROM JACK</span><h3>Here's your joke!</h3></div><button className="copy-button" type="button" onClick={copyJoke} aria-label="Copy joke">{copied ? <Check size={17} /> : <Copy size={17} />}</button></div>
              <p className="joke-text">{joke}</p>
              <div className="result-footer"><span>MADE WITH MISCHIEF <span className="tiny-star">✦</span></span><button type="button" onClick={getJoke} className="another-button" disabled={loading}><RotateCw size={14} /> Another one</button></div>
            </section>
          )}
        </div>
        <section className="subscribe-card" aria-labelledby="subscribe-title">
          <div className="subscribe-icon"><Mail size={19} /></div>
          <div className="subscribe-copy">
            <span className="mini-label">A LITTLE FUN IN YOUR INBOX</span>
            <h2 id="subscribe-title">Get jokes by email</h2>
            <p>Subscribe with your email and let Jack brighten your day.</p>
          </div>
          <form className="subscribe-form" onSubmit={subscribe}>
            <label className="sr-only" htmlFor="subscriber-email">Email address</label>
            <input
              id="subscriber-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              aria-describedby={subscriptionOutcome ? "subscription-outcome" : undefined}
              disabled={subscribing}
            />
            <button className="subscribe-button" type="submit" disabled={subscribing}>
              {subscribing ? <><RotateCw className="spin" size={16} /> Subscribing...</> : "Subscribe"}
            </button>
          </form>
          {subscriptionOutcome && (
            <p id="subscription-outcome" className={`subscription-outcome ${subscriptionOutcome.success ? "success" : "failure"}`} role={subscriptionOutcome.success ? "status" : "alert"}>
              {subscriptionOutcome.success && <Check size={15} />}{subscriptionOutcome.message}
            </p>
          )}
        </section>
        <div className="under-card"><span>NO BAD DAYS ALLOWED</span><span className="under-star">✳</span><span>JUST GOOD JOKES</span></div>
      </section>}

      <footer><span>© {new Date().getFullYear()} JACK THE JOKER</span><span><Terminal size={13} /> POWERED BY YOUR IMAGINATION</span></footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
