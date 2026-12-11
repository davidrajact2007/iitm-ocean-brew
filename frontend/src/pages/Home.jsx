import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock3,
  Coffee,
  Croissant,
  HeartHandshake,
  Leaf,
  MapPin,
  ShoppingBag,
  Sparkles,
  Star,
} from "lucide-react";
import { api } from "../services/api";
import ProductCard from "../components/ProductCard";

const categoryImages = {
  coffee: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900&q=80&auto=format&fit=crop",
  tea: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=900&q=80&auto=format&fit=crop",
  beverages: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=900&q=80&auto=format&fit=crop",
  snacks: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=900&q=80&auto=format&fit=crop",
};

const categoryIcons = {
  coffee: Coffee,
  tea: Leaf,
  beverages: Sparkles,
  snacks: Croissant,
};

function ProductSkeletons() {
  return Array.from({ length: 4 }).map((_, index) => (
    <div className="product-card skeleton-card" key={index}>
      <div className="skeleton skeleton-media" />
      <div className="product-body">
        <div className="skeleton skeleton-line wide" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line short" />
      </div>
    </div>
  ));
}

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([api("/api/products"), api("/api/categories")])
      .then(([productData, categoryData]) => {
        if (!active) return;
        setProducts(productData.products || []);
        setCategories(categoryData.categories || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const featured = products.filter((product) => product.is_available).slice(0, 4);

  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-glow hero-glow-one" aria-hidden="true" />
        <div className="hero-glow hero-glow-two" aria-hidden="true" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-line" /> IITM Ocean Engineering</span>
            <h1>
              Great coffee,<br />
              <span>great campus days.</span>
            </h1>
            <p className="hero-lede">
              Freshly brewed coffee, comforting chai and quick bites — made for the
              Ocean Engineering community at IIT Madras. Order ahead and pick it up
              without missing a beat.
            </p>
            <div className="hero-actions">
              <Link to="/menu" className="btn btn-caramel btn-large">
                Explore the menu <ArrowRight size={18} />
              </Link>
              <Link to="/about" className="btn btn-outline btn-large">Our story</Link>
            </div>
            <div className="hero-points">
              <span><Clock3 size={16} /> Order ahead, pick up when ready</span>
              <span><MapPin size={16} /> Right inside the department</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-arch" aria-hidden="true" />
            <div className="hero-image">
              <img
                src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&q=85&auto=format&fit=crop"
                alt="A freshly brewed cup of coffee on a wooden table"
              />
            </div>
            <div className="hero-float hero-float-top">
              <span className="hero-float-icon"><Coffee size={18} /></span>
              <div>
                <strong>Brewed fresh</strong>
                <small>Every single cup</small>
              </div>
            </div>
            <div className="hero-float hero-float-bottom">
              <span className="hero-float-icon hero-float-icon-light"><Star size={18} /></span>
              <div>
                <strong>Your campus coffee corner</strong>
                <small>Good coffee. Good company.</small>
              </div>
            </div>
            <span className="hero-bean hero-bean-one" aria-hidden="true" />
            <span className="hero-bean hero-bean-two" aria-hidden="true" />
          </div>
        </div>
      </section>

      <section className="feature-strip">
        <div className="container feature-strip-grid">
          <div className="feature-strip-item">
            <span><Coffee size={21} /></span>
            <div><strong>Freshly brewed</strong><small>Made to order, never sitting around</small></div>
          </div>
          <div className="feature-strip-item">
            <span><ShoppingBag size={21} /></span>
            <div><strong>Easy pickup</strong><small>Order online and skip the queue</small></div>
          </div>
          <div className="feature-strip-item">
            <span><HeartHandshake size={21} /></span>
            <div><strong>Made for campus</strong><small>A neighbourhood counter at IIT Madras</small></div>
          </div>
        </div>
      </section>

      <section className="section categories-section">
        <div className="container">
          <div className="section-head split-head">
            <div>
              <span className="eyebrow">Find your favourite</span>
              <h2>Something for every mood</h2>
              <p>From your first morning espresso to a late-afternoon snack.</p>
            </div>
            <Link to="/menu" className="text-link">See full menu <ArrowRight size={16} /></Link>
          </div>

          <div className="category-grid">
            {(loading ? Array.from({ length: 4 }) : categories).map((category, index) => {
              if (!category) {
                return <div className="category-card skeleton-card" key={index}><div className="skeleton skeleton-category" /></div>;
              }
              const Icon = categoryIcons[category.slug] || Coffee;
              return (
                <Link to={`/menu?category=${category.slug}`} className="category-card" key={category.id}>
                  <img src={categoryImages[category.slug] || categoryImages.coffee} alt={category.name} loading="lazy" />
                  <span className="category-shade" />
                  <span className="category-icon"><Icon size={20} /></span>
                  <span className="category-copy">
                    <strong>{category.name}</strong>
                    <small>{category.description}</small>
                  </span>
                  <span className="category-arrow"><ArrowRight size={17} /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section featured-section">
        <div className="container">
          <div className="section-head split-head">
            <div>
              <span className="eyebrow">Fresh from the counter</span>
              <h2>Popular right now</h2>
              <p>Real menu items, real prices, updated by the shop owner.</p>
            </div>
            <Link to="/menu" className="text-link">View everything <ArrowRight size={16} /></Link>
          </div>

          {error && (
            <div className="notice notice-error">
              <strong>We couldn't load the menu.</strong>
              <span>{error}</span>
              <button type="button" className="btn btn-small btn-outline" onClick={() => window.location.reload()}>Try again</button>
            </div>
          )}

          <div className="product-grid">
            {loading ? <ProductSkeletons /> : featured.length ? (
              featured.map((product) => <ProductCard key={product.id} product={product} />)
            ) : (
              <div className="empty-panel product-grid-empty">
                <Coffee size={30} />
                <h3>The menu is being refreshed</h3>
                <p>Please check back in a moment or visit the counter.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="story-section">
        <div className="container story-grid">
          <div className="story-images">
            <div className="story-image-large">
              <img
                src="https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=1100&q=85&auto=format&fit=crop"
                alt="Barista preparing coffee at Ocean Brew"
                loading="lazy"
              />
            </div>
            <div className="story-image-small">
              <img
                src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=700&q=85&auto=format&fit=crop"
                alt="A warm coffee shop interior"
                loading="lazy"
              />
            </div>
            <span className="story-stamp">IITM<br />OCEAN<br />BREW</span>
          </div>

          <div className="story-copy">
            <span className="eyebrow">More than just coffee</span>
            <h2>A little ritual between classes.</h2>
            <p>
              Ocean Brew is the coffee counter inside the Ocean Engineering Department
              at IIT Madras. We keep things simple: good beans, honest ingredients,
              friendly service and a menu that fits campus life.
            </p>
            <p>
              Whether you need a strong filter coffee before a lecture, a chai with
              friends or a quick snack between labs, there's always a reason to stop by.
            </p>
            <div className="story-values">
              <div><span><Coffee size={19} /></span><strong>Made with care</strong><small>Every drink prepared to order.</small></div>
              <div><span><Leaf size={19} /></span><strong>Simple ingredients</strong><small>Familiar flavours, done well.</small></div>
              <div><span><HeartHandshake size={19} /></span><strong>Campus first</strong><small>Built around the IITM community.</small></div>
            </div>
            <Link to="/about" className="btn btn-dark">Read our story <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>

      <section className="section why-section">
        <div className="container">
          <div className="section-head centered">
            <span className="eyebrow">The Ocean Brew way</span>
            <h2>Small counter. Big comfort.</h2>
            <p>No complicated loyalty schemes. Just a good cup, close to where you are.</p>
          </div>
          <div className="why-grid">
            <div className="why-card">
              <span className="why-number">01</span>
              <span className="why-icon"><Coffee size={22} /></span>
              <h3>Brewed to order</h3>
              <p>Your coffee starts when you order it — hot, fresh and exactly how you like it.</p>
            </div>
            <div className="why-card">
              <span className="why-number">02</span>
              <span className="why-icon"><ShoppingBag size={22} /></span>
              <h3>Order without waiting</h3>
              <p>Browse the live menu, add to cart and collect your order when it's ready.</p>
            </div>
            <div className="why-card">
              <span className="why-number">03</span>
              <span className="why-icon"><Sparkles size={22} /></span>
              <h3>Always up to date</h3>
              <p>Prices and availability come straight from the shop, so what you see is what you get.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-card">
          <div>
            <span className="eyebrow eyebrow-light">Ready when you are</span>
            <h2>Your next coffee is a few clicks away.</h2>
            <p>Choose your favourites, place the order and pick up at the counter.</p>
          </div>
          <Link to="/menu" className="btn btn-caramel btn-large">Order from the menu <ArrowRight size={18} /></Link>
        </div>
      </section>

      <section className="location-strip">
        <div className="container location-grid">
          <div className="location-copy">
            <span className="eyebrow">Come say hello</span>
            <h2>Find us on campus</h2>
            <p>We're inside the Ocean Engineering Department, IIT Madras. Easy to find, hard to walk past.</p>
          </div>
          <div className="location-details">
            <div><MapPin size={19} /><span><strong>Ocean Engineering Department</strong><small>IIT Madras, Chennai 600036</small></span></div>
            <div><Clock3 size={19} /><span><strong>Monday to Saturday</strong><small>8:00 AM – 8:00 PM</small></span></div>
            <div><Coffee size={19} /><span><strong>Pickup at the counter</strong><small>Order online or walk in</small></span></div>
          </div>
          <Link to="/contact" className="btn btn-outline">Contact & directions <ArrowRight size={16} /></Link>
        </div>
      </section>
    </div>
  );
}
