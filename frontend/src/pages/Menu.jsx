import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { api } from "../services/api";
import ProductCard from "../components/ProductCard";

function MenuSkeleton() {
  return (
    <div className="product-card skeleton-card">
      <div className="skeleton skeleton-media" />
      <div className="product-body">
        <div className="skeleton skeleton-line wide" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line short" />
      </div>
    </div>
  );
}

export default function Menu() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const activeCategory = searchParams.get("category") || "all";

  useEffect(() => {
    let active = true;
    Promise.all([api("/api/products"), api("/api/categories")])
      .then(([productData, categoryData]) => {
        if (!active) return;
        setProducts(productData.products || []);
        setCategories(categoryData.categories || []);
        setError("");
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

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    let list = products.filter((product) => {
      const matchesCategory = activeCategory === "all" || product.category_slug === activeCategory;
      const matchesSearch = !term ||
        product.name.toLowerCase().includes(term) ||
        (product.description || "").toLowerCase().includes(term) ||
        (product.category_name || "").toLowerCase().includes(term);
      const matchesAvailability = !onlyAvailable || Boolean(product.is_available);
      return matchesCategory && matchesSearch && matchesAvailability;
    });

    list = [...list].sort((a, b) => {
      if (sort === "price_asc") return a.price_paise - b.price_paise;
      if (sort === "price_desc") return b.price_paise - a.price_paise;
      if (sort === "name") return a.name.localeCompare(b.name);
      return new Date(b.created_at) - new Date(a.created_at);
    });

    return list;
  }, [products, activeCategory, search, sort, onlyAvailable]);

  const setCategory = (slug) => {
    if (slug === "all") setSearchParams({});
    else setSearchParams({ category: slug });
  };

  const resetFilters = () => {
    setSearch("");
    setSort("newest");
    setOnlyAvailable(false);
    setSearchParams({});
  };

  const hasFilters = search || activeCategory !== "all" || onlyAvailable || sort !== "newest";

  return (
    <div className="menu-page">
      <section className="page-hero menu-hero">
        <div className="container page-hero-inner">
          <span className="eyebrow eyebrow-light">Brewed fresh, all day</span>
          <h1>Our menu</h1>
          <p>Coffee, chai, coolers and quick bites — straight from the Ocean Brew counter.</p>
        </div>
      </section>

      <div className="container menu-container">
        <div className="menu-toolbar">
          <label className="search-field">
            <Search size={19} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search coffee, tea, snacks…"
              aria-label="Search menu"
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} aria-label="Clear search"><X size={16} /></button>
            )}
          </label>

          <div className="menu-toolbar-right">
            <label className="checkbox-field">
              <input type="checkbox" checked={onlyAvailable} onChange={(event) => setOnlyAvailable(event.target.checked)} />
              <span>Available only</span>
            </label>
            <label className="select-field">
              <SlidersHorizontal size={16} />
              <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort menu">
                <option value="newest">Newest first</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="name">Name A–Z</option>
              </select>
            </label>
          </div>
        </div>

        <div className="category-pills" role="tablist" aria-label="Menu categories">
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "all"}
            className={activeCategory === "all" ? "category-pill is-active" : "category-pill"}
            onClick={() => setCategory("all")}
          >
            All items
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={activeCategory === category.slug}
              className={activeCategory === category.slug ? "category-pill is-active" : "category-pill"}
              onClick={() => setCategory(category.slug)}
            >
              {category.name}
            </button>
          ))}
        </div>

        <div className="menu-result-bar">
          <span>
            {loading ? "Loading the menu…" : `${filtered.length} ${filtered.length === 1 ? "item" : "items"}${activeCategory !== "all" ? ` in ${categories.find((c) => c.slug === activeCategory)?.name || "this category"}` : ""}`}
          </span>
          {hasFilters && (
            <button type="button" className="text-button" onClick={resetFilters}>Clear filters</button>
          )}
        </div>

        {error ? (
          <div className="empty-panel">
            <h3>Couldn't load the menu</h3>
            <p>{error}</p>
            <button type="button" className="btn btn-dark" onClick={() => window.location.reload()}>Try again</button>
          </div>
        ) : loading ? (
          <div className="product-grid">
            {Array.from({ length: 8 }).map((_, index) => <MenuSkeleton key={index} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-panel">
            <h3>No items match that search</h3>
            <p>Try a different keyword or category — or clear the filters to see everything.</p>
            <button type="button" className="btn btn-dark" onClick={resetFilters}>Show full menu</button>
          </div>
        ) : (
          <div className="product-grid menu-product-grid">
            {filtered.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}

        <div className="menu-footnote">
          <p>
            Prices include the item only. Pickup at the Ocean Engineering counter is free.
            Out-of-stock items cannot be added to your cart.
          </p>
        </div>
      </div>
    </div>
  );
}
