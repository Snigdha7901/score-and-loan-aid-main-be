CREATE TABLE IF NOT EXISTS loan_details (
  id SERIAL PRIMARY KEY,
  subscriber_id INTEGER REFERENCES subscribers(subscriber_id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  emi INTEGER,
  due_date DATE,
  status VARCHAR(20),
  total_amount BIGINT,
  remaining BIGINT,
  tenure VARCHAR(50),
  start_date DATE,
  closed_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS credit_card_emi_details (
  id SERIAL PRIMARY KEY,
  subscriber_id INTEGER REFERENCES subscribers(subscriber_id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  emi INTEGER,
  due_date DATE,
  status VARCHAR(20),
  total_amount BIGINT,
  remaining BIGINT,
  tenure VARCHAR(50),
  start_date DATE,
  closed_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
