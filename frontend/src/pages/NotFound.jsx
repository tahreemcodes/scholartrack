import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="window empty not-found">
      <p className="big-emoji" aria-hidden="true">📕</p>
      <h1>404</h1>
      <p>This page has been checked out. We couldn't find it on the shelf.</p>
      <Link className="btn btn-primary" to="/dashboard">Back to your desk</Link>
    </div>
  );
}
