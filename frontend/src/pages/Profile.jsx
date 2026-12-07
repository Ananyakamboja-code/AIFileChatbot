import { useAuth } from '../context/AuthContext.jsx';
import { formatDateTime } from '../utils/format.js';

export default function Profile() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Profile</h1>
      </div>
      <div className="card profile-card">
        <div className="profile-avatar">
          {user.profileImage ? (
            <img src={user.profileImage} alt="" />
          ) : (
            <span className="avatar-fallback big">
              {user.name?.[0]?.toUpperCase() || 'U'}
            </span>
          )}
        </div>
        <dl className="profile-details">
          <div>
            <dt>Name</dt>
            <dd>{user.name}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Sign-in method</dt>
            <dd>{user.authProvider === 'GOOGLE' ? 'Google' : 'Email & Password'}</dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>{formatDateTime(user.createdAt)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
