CREATE TABLE IF NOT EXISTS factory_analytics_settings (
  factory_id BIGINT UNSIGNED NOT NULL,
  harvest_pool_radius_km DECIMAL(5, 2) NOT NULL DEFAULT 2.00,
  watch_fulfillment_pct DECIMAL(5, 2) NOT NULL DEFAULT 90.00,
  high_risk_fulfillment_pct DECIMAL(5, 2) NOT NULL DEFAULT 75.00,
  projection_days INT UNSIGNED NOT NULL DEFAULT 7,
  updated_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (factory_id),
  CONSTRAINT fk_fas_factory FOREIGN KEY (factory_id) REFERENCES factories(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_fas_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_be_factory_ts ON batch_events (factory_id, event_timestamp);
CREATE INDEX idx_farmers_factory_village ON farmers (factory_id, village);
