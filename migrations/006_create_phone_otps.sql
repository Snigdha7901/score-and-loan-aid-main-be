CREATE TABLE IF NOT EXISTS phone_otps (
  id BIGSERIAL PRIMARY KEY,
  mobile_number VARCHAR(20) NOT NULL,
  otp_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  session_token_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS phone_otps_mobile_number_created_at_idx
ON phone_otps (mobile_number, created_at DESC);
