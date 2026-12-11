import { Link } from "react-router-dom";
import { ArrowRight, Coffee, HeartHandshake, Leaf, MapPin } from "lucide-react";

export default function About() {
  return (
    <div className="about-page">
      <section className="page-hero">
        <div className="container page-hero-inner">
          <span className="eyebrow eyebrow-light">Our story</span>
          <h1>Built around a simple cup.</h1>
          <p>Ocean Brew is a small coffee counter with a big place in campus life.</p>
        </div>
      </section>

      <section className="section">
        <div className="container about-intro">
          <div className="about-intro-copy">
            <span className="eyebrow">Where it started</span>
            <h2>A coffee corner for the Ocean Engineering community.</h2>
            <p>
              The department is full of long days — lectures, lab work, project meetings
              and the occasional deadline. Ocean Brew began with a straightforward idea:
              make those days a little better with good coffee and something nice to eat.
            </p>
            <p>
              We keep the menu focused. Coffee is brewed fresh, chai is made the way it
              should be, and the snacks are the kind you actually want between classes.
              No fuss, no gimmicks — just a warm counter where you're always welcome.
            </p>
          </div>
          <div className="about-intro-image">
            <img
              src="https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=1100&q=85&auto=format&fit=crop"
              alt="Fresh coffee being prepared at the counter"
              loading="lazy"
            />
            <span className="about-image-tag"><MapPin size={16} /> Ocean Engineering, IIT Madras</span>
          </div>
        </div>
      </section>

      <section className="about-values-section">
        <div className="container">
          <div className="section-head centered">
            <span className="eyebrow">What matters to us</span>
            <h2>Three things we won't compromise on.</h2>
          </div>
          <div className="about-values">
            <div className="about-value">
              <span><Coffee size={23} /></span>
              <h3>Freshness first</h3>
              <p>Drinks are prepared when you order. Fresh milk, freshly brewed coffee, no shortcuts.</p>
            </div>
            <div className="about-value">
              <span><Leaf size={23} /></span>
              <h3>Honest ingredients</h3>
              <p>Simple recipes with ingredients you recognise, priced fairly for campus life.</p>
            </div>
            <div className="about-value">
              <span><HeartHandshake size={23} /></span>
              <h3>Community at the centre</h3>
              <p>Students, faculty and staff share the same counter. That's exactly how we like it.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container about-gallery">
          <img src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=900&q=85&auto=format&fit=crop" alt="Cosy coffee shop seating" loading="lazy" />
          <img src="https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=900&q=85&auto=format&fit=crop" alt="A cup of coffee on a table" loading="lazy" />
          <img src="https://images.unsplash.com/photo-1498804103079-a6351b050096?w=900&q=85&auto=format&fit=crop" alt="Coffee beans and brewing equipment" loading="lazy" />
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-card">
          <div>
            <span className="eyebrow eyebrow-light">Come by</span>
            <h2>Good coffee is better shared.</h2>
            <p>Bring a friend, take a break, and try something from the menu.</p>
          </div>
          <Link to="/menu" className="btn btn-caramel btn-large">Browse the menu <ArrowRight size={18} /></Link>
        </div>
      </section>
    </div>
  );
}
