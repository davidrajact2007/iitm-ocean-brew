import { Link } from "react-router-dom";
import { Coffee, Mail, MapPin, Clock3, ArrowUpRight } from "lucide-react";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand brand-light">
            <span className="brand-mark brand-mark-light"><Coffee size={23} strokeWidth={1.9} /></span>
            <span className="brand-copy">
              <strong>IITM OCEAN BREW</strong>
              <small>Brewed for campus life</small>
            </span>
          </Link>
          <p>
            A warm cup, a quick bite and a place to pause between classes.
            Proudly serving the Ocean Engineering community at IIT Madras.
          </p>
          <span className="footer-note">Est. for the IITM campus community</span>
        </div>

        <div className="footer-col">
          <h3>Explore</h3>
          <Link to="/">Home</Link>
          <Link to="/menu">Our Menu</Link>
          <Link to="/about">About Us</Link>
          <Link to="/contact">Contact</Link>
        </div>

        <div className="footer-col">
          <h3>Your order</h3>
          <Link to="/cart">Shopping Cart</Link>
          <Link to="/orders">My Orders</Link>
          <Link to="/login">Customer Login</Link>
          <Link to="/admin/login">Staff Login</Link>
        </div>

        <div className="footer-col footer-contact">
          <h3>Find us</h3>
          <p><MapPin size={17} /> Ocean Engineering Department<br />IIT Madras, Chennai 600036</p>
          <p><Clock3 size={17} /> Mon–Fri 8 AM–8 PM · Sat 9 AM–6 PM</p>
          <p><Mail size={17} /> Visit the counter for bulk orders</p>
          <a
            href="https://maps.google.com/?q=IIT+Madras+Ocean+Engineering+Department"
            target="_blank"
            rel="noreferrer"
          >
            Get directions <ArrowUpRight size={15} />
          </a>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} IITM Ocean Brew. All rights reserved.</span>
        <span>Freshly brewed on campus.</span>
      </div>
    </footer>
  );
}
