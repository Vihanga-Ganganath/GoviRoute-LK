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
import { useLanguage } from "../translations/LanguageContext";

export default function Profile() {
  const { user, checking, error, retry } = useAuth();

  // Access the global translation function
  const { t, translateDistrict, translateMessage } = useLanguage();

  // Check the authenticated session
  if (checking) {
    return (
      <p className="api-state">
        {t("common.checkingSession")}
      </p>
    );
  }

  // Handle authentication errors
  if (error) {
    return (
      <div className="api-state" role="alert">
        {translateMessage(error)}

        <button className="btn" onClick={retry}>
          {t("common.retry")}
        </button>
      </div>
    );
  }

  // Redirect unauthenticated users to the login page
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

  // Translate the account role
  const roleKey = `roles.${user.role}`;
  const translatedRole = t(roleKey);

  const roleName =
    translatedRole === roleKey
      ? user.role
      : translatedRole;

  // Personal information fields
  const personalDetails = [
    {
      id: "fullName",
      icon: User,
      label: t("profile.fullName"),
      value: user.full_name,
    },
    {
      id: "email",
      icon: Mail,
      label: t("profile.email"),
      value: user.email,
    },
    {
      id: "district",
      icon: MapPin,
      label: t("profile.district"),
      value: translateDistrict(user.district),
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
        {t("common.backToDashboard")}
      </Link>

      {/* Profile page heading */}
      <div className="profile-page-heading">
        <h1>{t("profile.title")}</h1>

        <p>{t("profile.subtitle")}</p>
      </div>

      {/* Profile identity card */}
      <section className="profile-identity-card">
        <div className="profile-avatar">
          {initials}
        </div>

        <div className="profile-identity-details">
          <h2>{user.full_name}</h2>

          <p>
            {roleName} {t("common.account")}
          </p>

          <span className="profile-authenticated">
            <ShieldCheck size={16} />
            {t("profile.authenticated")}
          </span>
        </div>
      </section>

      {/* Personal information */}
      <section className="profile-information-card">
        <h2>{t("profile.personalInformation")}</h2>

        <p>{t("profile.personalSubtitle")}</p>

        <div className="profile-details-grid">
          {personalDetails.map(
            ({ id, icon: Icon, label, value }) => (
              <div
                className="profile-detail-item"
                key={id}
              >
                <div className="profile-detail-icon">
                  <Icon size={20} />
                </div>

                <div>
                  <span>{label}</span>

                  <strong>
                    {value || t("profile.notProvided")}
                  </strong>
                </div>
              </div>
            )
          )}
        </div>
      </section>

      {/* Account information */}
      <section className="profile-information-card">
        <h2>{t("profile.accountInformation")}</h2>

        <p>{t("profile.accountSubtitle")}</p>

        <div className="profile-details-grid">

          {/* User ID */}
          <div className="profile-detail-item">
            <div className="profile-detail-icon">
              <Fingerprint size={20} />
            </div>

            <div>
              <span>{t("profile.userId")}</span>

              <strong>{user.id}</strong>
            </div>
          </div>

          {/* Account role */}
          <div className="profile-detail-item">
            <div className="profile-detail-icon">
              <ShieldCheck size={20} />
            </div>

            <div>
              <span>{t("profile.accountRole")}</span>

              <strong>{roleName}</strong>
            </div>
          </div>

          {/* Average rating */}
          {user.avg_rating != null && (
            <div className="profile-detail-item">
              <div className="profile-detail-icon">
                <Star size={20} />
              </div>

              <div>
                <span>{t("profile.averageRating")}</span>

                <strong>{user.avg_rating}</strong>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}