CREATE TABLE IF NOT EXISTS daily_demand (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  demand_date DATE NOT NULL,
  crushing_capacity_kg INT UNSIGNED NOT NULL,
  daily_target_kg INT UNSIGNED NOT NULL,
  usable_stock_kg INT UNSIGNED NOT NULL DEFAULT 0,
  operating_start_time TIME NOT NULL DEFAULT '06:00:00',
  operating_end_time TIME NOT NULL DEFAULT '22:00:00',
  updated_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_daily_demand_factory_date (factory_id, demand_date),
  CONSTRAINT fk_daily_demand_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_daily_demand_user
    FOREIGN KEY (updated_by) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS confirmed_deliveries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  delivery_date DATE NOT NULL,
  reference_code VARCHAR(60) NOT NULL,
  source_label VARCHAR(150) NOT NULL,
  quantity_kg INT UNSIGNED NOT NULL,
  status ENUM('confirmed', 'received_in_stock', 'cancelled') NOT NULL DEFAULT 'confirmed',
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_deliveries_factory_date_ref (factory_id, delivery_date, reference_code),
  KEY idx_deliveries_factory_date_status (factory_id, delivery_date, status),
  CONSTRAINT fk_deliveries_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_deliveries_user
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS harvesting_crews (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  contractor_user_id BIGINT UNSIGNED NULL,
  contractor_name VARCHAR(150) NOT NULL,
  crew_name VARCHAR(120) NOT NULL,
  daily_capacity_kg INT UNSIGNED NOT NULL,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  unavailable_reason VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_crews_factory_name (factory_id, crew_name),
  KEY idx_crews_factory_avail (factory_id, is_available),
  CONSTRAINT fk_crews_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_crews_contractor_user
    FOREIGN KEY (contractor_user_id) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS transport_vehicles (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  contractor_user_id BIGINT UNSIGNED NULL,
  vehicle_number VARCHAR(60) NOT NULL,
  vehicle_type VARCHAR(60) NOT NULL,
  carrying_capacity_kg INT UNSIGNED NOT NULL,
  max_trips_per_day INT UNSIGNED NOT NULL DEFAULT 2,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  unavailable_reason VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vehicles_factory_number (factory_id, vehicle_number),
  KEY idx_vehicles_factory_avail (factory_id, is_available),
  CONSTRAINT fk_vehicles_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_vehicles_contractor_user
    FOREIGN KEY (contractor_user_id) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS delivery_slots (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  slot_label VARCHAR(80) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  max_capacity_kg INT UNSIGNED NOT NULL,
  max_vehicles INT UNSIGNED NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_slots_factory_label (factory_id, slot_label),
  CONSTRAINT fk_slots_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;