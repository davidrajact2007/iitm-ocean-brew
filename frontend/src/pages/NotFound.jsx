import { Link } from "react-router-dom";
import { ArrowLeft, Coffee } from "lucide-react";

export default function NotFound() {
  return (
    <div className="not-found-page">
      <div className="container not-found-inner">
        <span className="not-found-code">404</span>
        <span className="eyebrow">Page not found</span>
        <h1>This one's off the menu.</h1>
        <p>The page you're looking for doesn't exist or may have moved.</p>
        <div className="not-found-actions">
          <Link to="/" className="btn btn-dark btn-large"><ArrowLeft size={17} /> Back home</Link>
          <Link to="/menu" className="btn btn-outline btn-large"><Coffee size={17} /> Browse the menu</Link>
        </div>
      </div>
    </div>
  );
}
