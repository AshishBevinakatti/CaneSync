CREATE TABLE IF NOT EXISTS crop_maturity_rules (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  variety VARCHAR(80) NOT NULL,
  min_maturity_days INT UNSIGNED NOT NULL DEFAULT 330,
  approaching_days INT UNSIGNED NOT NULL DEFAULT 300,
  min_brix DECIMAL(4, 2) NULL DEFAULT 18.00,
  inspection_valid_days INT UNSIGNED NOT NULL DEFAULT 14,
  harvest_window_days INT UNSIGNED NOT NULL DEFAULT 21,
  updated_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_rules_factory_variety (factory_id, variety),
  CONSTRAINT fk_rules_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_rules_user
    FOREIGN KEY (updated_by) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plot_inspections (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  plot_id BIGINT UNSIGNED NOT NULL,
  officer_id BIGINT UNSIGNED NOT NULL,
  inspection_date DATE NOT NULL,
  crop_health ENUM('good', 'moderate', 'poor', 'damaged') NOT NULL,
  brix DECIMAL(4, 2) NULL,
  estimated_yield_kg INT UNSIGNED NOT NULL,
  estimated_ready_date DATE NULL,
  recommended_window_start DATE NULL,
  recommended_window_end DATE NULL,
  verified_status ENUM(
    'not_ready',
    'approaching_maturity',
    'ready_for_harvesting',
    'harvested'
  ) NOT NULL,
  observations VARCHAR(500) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_inspections_plot_date (factory_id, plot_id, inspection_date, id),
  CONSTRAINT fk_inspections_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_inspections_plot
    FOREIGN KEY (plot_id) REFERENCES plots(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_inspections_officer
    FOREIGN KEY (officer_id) REFERENCES users(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;