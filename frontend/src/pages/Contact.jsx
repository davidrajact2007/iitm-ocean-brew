import { Link } from "react-router-dom";
import { ArrowRight, Clock3, Coffee, Mail, MapPin, Phone, ShoppingBag } from "lucide-react";

export default function Contact() {
  return (
    <div className="contact-page">
      <section className="page-hero">
        <div className="container page-hero-inner">
          <span className="eyebrow eyebrow-light">Contact</span>
          <h1>We'd love to see you.</h1>
          <p>Find the counter, check the hours, or get in touch about a bulk order.</p>
        </div>
      </section>

      <section className="section">
        <div className="container contact-grid">
          <div className="contact-card">
            <span className="contact-icon"><MapPin size={22} /></span>
            <h2>Visit the counter</h2>
            <p>Ocean Engineering Department<br />IIT Madras, Chennai 600036<br />Tamil Nadu, India</p>
            <a
              href="https://maps.google.com/?q=IIT+Madras+Ocean+Engineering+Department"
              target="_blank"
              rel="noreferrer"
              className="text-link"
            >
              Open in Google Maps <ArrowRight size={15} />
            </a>
          </div>

          <div className="contact-card">
            <span className="contact-icon"><Clock3 size={22} /></span>
            <h2>Opening hours</h2>
            <p>Monday – Friday<br />8:00 AM – 8:00 PM</p>
            <p>Saturday<br />9:00 AM – 6:00 PM</p>
            <span className="contact-note">Closed on Sundays and institute holidays.</span>
          </div>

          <div className="contact-card">
            <span className="contact-icon"><Phone size={22} /></span>
            <h2>Bulk orders & queries</h2>
            <p>
              Planning a department event or a small get-together? Speak to the team
              at the counter and we'll help you put together an order.
            </p>
            <a href="mailto:oceanbrew@smail.iitm.ac.in" className="text-link">
              <Mail size={15} /> oceanbrew@smail.iitm.ac.in
            </a>
          </div>

          <div className="contact-card contact-card-accent">
            <span className="contact-icon"><ShoppingBag size={22} /></span>
            <h2>Order online</h2>
            <p>Browse the live menu, add items to your cart and collect them at the counter.</p>
            <Link to="/menu" className="btn btn-caramel">Start an order <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      <section className="section contact-faq-section">
        <div className="container contact-faq">
          <div>
            <span className="eyebrow">Good to know</span>
            <h2>Quick answers</h2>
            <p>Everything you need before your first order.</p>
          </div>
          <div className="faq-list">
            <details>
              <summary>How does pickup work?</summary>
              <p>Place an order online and collect it from the Ocean Brew counter. You'll see the order status on your orders page.</p>
            </details>
            <details>
              <summary>Do I need an account to order?</summary>
              <p>You can browse and build a cart without an account. To place and track an order you'll need to log in or create a free customer account.</p>
            </details>
            <details>
              <summary>What if an item is out of stock?</summary>
              <p>Out-of-stock items stay visible on the menu but cannot be added to your cart. Check back later — the shop owner updates availability directly.</p>
            </details>
            <details>
              <summary>Can I pay online?</summary>
              <p>Online payment is available when the shop has configured its payment gateway. Cash at the counter always works.</p>
            </details>
          </div>
        </div>
      </section>

      <section className="contact-map-section">
        <div className="container">
          <div className="contact-map-card">
            <div>
              <span className="eyebrow eyebrow-light">Location</span>
              <h2>Inside IIT Madras</h2>
              <p>Look for the Ocean Engineering Department, then follow the smell of fresh coffee.</p>
            </div>
            <a
              href="https://maps.google.com/?q=IIT+Madras+Ocean+Engineering+Department"
              target="_blank"
              rel="noreferrer"
              className="btn btn-caramel"
            >
              <MapPin size={16} /> Get directions
            </a>
            <span className="contact-map-coffee" aria-hidden="true"><Coffee size={80} /></span>
          </div>
        </div>
      </section>
    </div>
  );
}
