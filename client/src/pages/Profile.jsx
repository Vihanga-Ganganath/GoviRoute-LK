import {
  User,
  Mail,
  MapPin,
  ShieldCheck,
  Fingerprint,
  Star,
  ArrowLeft,
} from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { portalFor } from "../services/session";

export default function Profile() {
  const { user, checking, error, retry } = useAuth();

  // Check the authenticated session
  if (checking) {
    return (
      <p className="api-state">
        Checking your session…
      </p>
    );
  }

  if (error) {
    return (
      <div className="api-state" role="alert">
        {error}
        <button className="btn" onClick={retry}>
          Retry
        </button>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Generate initials for the profile avatar
  const initials = (user.full_name || "User")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join("")
    .toUpperCase();

  // Format account role names
  const roleNames = {
    FARMER: "Farmer",
    QA_OFFICER: "QA Officer",
    AGENT: "Local Agent",
    EXPORTER: "Exporter",
    FOREIGN_BUYER: "Foreign Buyer",
  };

  const roleName = roleNames[user.role] || user.role;

  // Personal information fields
  const personalDetails = [
    {
      icon: User,
      label: "Full name",
      value: user.full_name,
    },
    {
      icon: Mail,
      label: "Email address",
      value: user.email,
    },
    {
      icon: MapPin,
      label: "District",
      value: user.district,
    },
  ];

  return (
    <div className="user-profile-page">

      {/* Return to the user's dashboard */}
      <Link
        to={portalFor[user.role] || "/"}
        className="profile-back-link"
      >
        <ArrowLeft size={18} />
        Back to Dashboard
      </Link>

      {/* Profile page heading */}
      <div className="profile-page-heading">
        <h1>My Profile</h1>
        <p>
          View your personal and account information.
        </p>
      </div>

      {/* Profile identity card */}
      <section className="profile-identity-card">
        <div className="profile-avatar">
          {initials}
        </div>

        <div className="profile-identity-details">
          <h2>{user.full_name}</h2>
          <p>{roleName} Account</p>

          <span className="profile-authenticated">
            <ShieldCheck size={16} />
            Authenticated account
          </span>
        </div>
      </section>

      {/* Personal information */}
      <section className="profile-information-card">
        <h2>Personal Information</h2>
        <p>Your registered personal details.</p>

        <div className="profile-details-grid">
          {personalDetails.map(
            ({ icon: Icon, label, value }) => (
              <div
                className="profile-detail-item"
                key={label}
              >
                <div className="profile-detail-icon">
                  <Icon size={20} />
                </div>

                <div>
                  <span>{label}</span>
                  <strong>
                    {value || "Not provided"}
                  </strong>
                </div>
              </div>
            )
          )}
        </div>
      </section>

      {/* Account information */}
      <section className="profile-information-card">
        <h2>Account Information</h2>
        <p>Details associated with your account.</p>

        <div className="profile-details-grid">
          <div className="profile-detail-item">
            <div className="profile-detail-icon">
              <Fingerprint size={20} />
            </div>

            <div>
              <span>User ID</span>
              <strong>{user.id}</strong>
            </div>
          </div>

          <div className="profile-detail-item">
            <div className="profile-detail-icon">
              <ShieldCheck size={20} />
            </div>

            <div>
              <span>Account role</span>
              <strong>{roleName}</strong>
            </div>
          </div>

          {user.avg_rating != null && (
            <div className="profile-detail-item">
              <div className="profile-detail-icon">
                <Star size={20} />
              </div>

              <div>
                <span>Average rating</span>
                <strong>{user.avg_rating}</strong>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}