-- FoodReview MVP schema and seed data (SQLite/libsql)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  city TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS restaurants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  cuisine_type TEXT NOT NULL,
  price_range TEXT NOT NULL,
  schedule TEXT NOT NULL,
  phone TEXT NOT NULL,
  cover_image_url TEXT,
  avg_rating REAL NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'approved',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  restaurant_id INTEGER NOT NULL,
  rating INTEGER NOT NULL,
  food_rating INTEGER,
  service_rating INTEGER,
  ambiance_rating INTEGER,
  comment TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS review_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  review_id INTEGER NOT NULL,
  image_url TEXT NOT NULL,
  FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  restaurant_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, restaurant_id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_restaurants_filters ON restaurants(city, cuisine_type, price_range, avg_rating);
CREATE INDEX IF NOT EXISTS idx_reviews_restaurant ON reviews(restaurant_id, status);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);

INSERT OR IGNORE INTO user (id, name, email, emailVerified, image, createdAt, updatedAt, role, username, displayUsername) VALUES
  ('admin-demo', 'Admin FoodReview', 'admin@foodreview.com', 1, 'https://api.dicebear.com/9.x/initials/svg?seed=Admin%20FoodReview&backgroundColor=ffdfbf', strftime('%s','now') * 1000, strftime('%s','now') * 1000, 'admin', 'adminfoodreview', 'Admin FoodReview'),
  ('user-demo', 'Laura Gourmet', 'user@foodreview.com', 1, 'https://api.dicebear.com/9.x/initials/svg?seed=Laura%20Gourmet&backgroundColor=ffd5dc', strftime('%s','now') * 1000, strftime('%s','now') * 1000, 'user', 'lauragourmet', 'Laura Gourmet');

INSERT OR IGNORE INTO account (id, accountId, providerId, userId, password, createdAt, updatedAt) VALUES
  ('account-admin-demo', 'admin-demo', 'credential', 'admin-demo', 'admin123', strftime('%s','now') * 1000, strftime('%s','now') * 1000),
  ('account-user-demo', 'user-demo', 'credential', 'user-demo', 'user123', strftime('%s','now') * 1000, strftime('%s','now') * 1000);

INSERT OR IGNORE INTO users (id, name, email, password_hash, city, avatar_url, role) VALUES
  ('admin-demo', 'Admin FoodReview', 'admin@foodreview.com', 'admin123', 'Madrid', 'https://api.dicebear.com/9.x/initials/svg?seed=Admin%20FoodReview&backgroundColor=ffdfbf', 'admin'),
  ('user-demo', 'Laura Gourmet', 'user@foodreview.com', 'user123', 'Barcelona', 'https://api.dicebear.com/9.x/initials/svg?seed=Laura%20Gourmet&backgroundColor=ffd5dc', 'user');

INSERT OR IGNORE INTO restaurants (id, name, description, address, city, cuisine_type, price_range, schedule, phone, cover_image_url, avg_rating, review_count, status) VALUES
  (1, 'Luna Naranja', 'Cocina mediterránea de temporada con brasas suaves y una sala íntima para cenas especiales.', 'Calle del Prado 18', 'Madrid', 'Española', '€€', 'Lun-Dom 13:00-23:30', '+34 910 111 222', '/images/restaurant_demo_1.jpeg', 4.7, 2, 'approved'),
  (2, 'Trattoria Alba', 'Pasta fresca, focaccia y vinos italianos en un comedor cálido de barrio.', 'Carrer de Mallorca 210', 'Barcelona', 'Italiana', '€€', 'Mar-Dom 12:30-00:00', '+34 930 222 333', '/images/cat_italian_2.jpeg', 4.5, 1, 'approved'),
  (3, 'Sakura del Turia', 'Sushi de autor y robata japonesa con barra abierta y producto local valenciano.', 'Gran Via Marqués del Túria 45', 'Valencia', 'Japonesa', '€€€', 'Mié-Dom 13:30-23:00', '+34 960 333 444', '/images/cat_japanese_3.jpeg', 4.8, 1, 'approved'),
  (4, 'Maíz Azul', 'Tacos, moles y margaritas artesanales en formato informal y colorido.', 'Calle Espíritu Santo 9', 'Madrid', 'Mexicana', '€', 'Lun-Sáb 12:00-23:00', '+34 910 444 555', '/images/cat_mexican_4.jpeg', 4.2, 1, 'approved'),
  (5, 'Brasa & Burger', 'Hamburguesas premium, costillas ahumadas y cerveza craft en ambiente americano.', 'Avinguda Diagonal 520', 'Barcelona', 'Americana', '€€', 'Lun-Dom 13:00-01:00', '+34 930 555 666', '/images/cat_american_1.jpeg', 4.1, 0, 'pending'),
  (6, 'La Huerta Secreta', 'Platos vegetarianos creativos, arroces ligeros y postres caseros con terraza.', 'Calle Colón 28', 'Valencia', 'Mediterránea', '€€', 'Lun-Vie 11:30-22:30', '+34 960 666 777', '/images/restaurant_demo_4.jpeg', 4.4, 0, 'approved');

INSERT OR IGNORE INTO reviews (id, user_id, restaurant_id, rating, food_rating, service_rating, ambiance_rating, comment, status) VALUES
  (1, 'user-demo', 1, 5, 5, 5, 4, 'La lubina a la brasa fue espectacular y el servicio cuidó cada detalle.', 'published'),
  (2, 'admin-demo', 1, 4, 4, 5, 5, 'Ambiente precioso para una cena tranquila. Volvería por los entrantes.', 'published'),
  (3, 'user-demo', 2, 5, 5, 4, 4, 'La pasta fresca se nota; el tiramisú merece visita propia.', 'published'),
  (4, 'user-demo', 3, 5, 5, 5, 5, 'Nigiris muy finos y una sala elegante sin ser rígida.', 'published'),
  (5, 'admin-demo', 4, 4, 4, 4, 4, 'Tacos sabrosos, buen precio y música animada.', 'published');

INSERT OR IGNORE INTO review_images (id, review_id, image_url) VALUES
  (1, 1, '/images/restaurant_demo_3.jpeg'),
  (2, 3, '/images/cat_italian_1.jpeg'),
  (3, 4, '/images/cat_japanese_4.jpeg');

INSERT OR IGNORE INTO favorites (user_id, restaurant_id) VALUES
  ('user-demo', 1),
  ('user-demo', 3),
  ('admin-demo', 2);
