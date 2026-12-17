CREATE TABLE IF NOT EXISTS farmers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  name VARCHAR(150) NOT NULL,
  village VARCHAR(120) NOT NULL,
  contact_number VARCHAR(30) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_farmers_factory_contact (factory_id, contact_number),
  UNIQUE KEY uq_farmers_factory_user (factory_id, user_id),
  KEY idx_farmers_factory_village (factory_id, village),
  CONSTRAINT fk_farmers_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_farmers_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plots (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NOT NULL,
  plot_code VARCHAR(50) NOT NULL,
  area_acres DECIMAL(8, 2) NOT NULL,
  sugarcane_variety VARCHAR(80) NOT NULL,
  planting_date DATE NOT NULL,
  estimated_yield_kg INT UNSIGNED NOT NULL,
  latitude DECIMAL(9, 6) NULL,
  longitude DECIMAL(9, 6) NULL,
  crop_status ENUM(
    'growing',
    'mature',
    'ready_for_harvest',
    'harvesting',
    'harvested'
  ) NOT NULL DEFAULT 'growing',
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_plots_farmer_code (factory_id, farmer_id, plot_code),
  KEY idx_plots_factory_status (factory_id, crop_status),
  KEY idx_plots_factory_variety (factory_id, sugarcane_variety),
  CONSTRAINT fk_plots_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_plots_farmer
    FOREIGN KEY (farmer_id) REFERENCES farmers(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;