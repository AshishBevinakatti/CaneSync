ALTER TABLE factories
  ADD COLUMN latitude DECIMAL(9, 6) NULL AFTER location,
  ADD COLUMN longitude DECIMAL(9, 6) NULL AFTER latitude;

ALTER TABLE plots
  ADD COLUMN distance_km DECIMAL(6, 2) NULL AFTER longitude,
  ADD COLUMN is_accessible TINYINT(1) NOT NULL DEFAULT 1 AFTER distance_km,
  ADD COLUMN allow_partial_harvest TINYINT(1) NOT NULL DEFAULT 1 AFTER is_accessible,
  ADD COLUMN estimated_trip_minutes INT UNSIGNED NULL AFTER allow_partial_harvest;

ALTER TABLE plot_inspections
  ADD COLUMN urgency ENUM('low', 'medium', 'high', 'critical') NULL DEFAULT NULL AFTER verified_status;

ALTER TABLE harvesting_crews
  ADD COLUMN available_start_time TIME NULL AFTER is_available,
  ADD COLUMN available_end_time TIME NULL AFTER available_start_time;

ALTER TABLE transport_vehicles
  ADD COLUMN available_start_time TIME NULL AFTER is_available,
  ADD COLUMN available_end_time TIME NULL AFTER available_start_time;

CREATE TABLE IF NOT EXISTS harvest_schedules (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  scheduling_date DATE NOT NULL,
  status ENUM('draft', 'approved', 'rejected', 'superseded') NOT NULL DEFAULT 'draft',
  version INT UNSIGNED NOT NULL DEFAULT 1,
  daily_target_kg INT UNSIGNED NOT NULL DEFAULT 0,
  crushing_capacity_kg INT UNSIGNED NOT NULL DEFAULT 0,
  effective_target_kg INT UNSIGNED NOT NULL DEFAULT 0,
  usable_stock_kg INT UNSIGNED NOT NULL DEFAULT 0,
  confirmed_arrivals_kg INT UNSIGNED NOT NULL DEFAULT 0,
  remaining_demand_kg INT UNSIGNED NOT NULL DEFAULT 0,
  planned_quantity_kg INT UNSIGNED NOT NULL DEFAULT 0,
  remaining_shortage_kg INT UNSIGNED NOT NULL DEFAULT 0,
  fulfillment_percent DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  eligible_crop_count INT UNSIGNED NOT NULL DEFAULT 0,
  rejected_crop_count INT UNSIGNED NOT NULL DEFAULT 0,
  summary_json JSON NOT NULL,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_schedules_factory_date_status (factory_id, scheduling_date, status),
  CONSTRAINT fk_schedules_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_schedules_user
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedule_allocations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  schedule_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NOT NULL,
  plot_id BIGINT UNSIGNED NOT NULL,
  priority_score DECIMAL(6, 2) NOT NULL,
  maturity_window_score DECIMAL(6, 2) NOT NULL,
  urgency_score DECIMAL(6, 2) NOT NULL,
  distance_score DECIMAL(6, 2) NOT NULL,
  distance_km DECIMAL(6, 2) NULL,
  distance_source VARCHAR(40) NOT NULL,
  urgency_source VARCHAR(40) NOT NULL,
  allocated_quantity_kg INT UNSIGNED NOT NULL,
  crew_ids_json JSON NOT NULL,
  vehicle_ids_json JSON NOT NULL,
  slot_ids_json JSON NOT NULL,
  estimated_harvest_start TIME NOT NULL,
  estimated_harvest_end TIME NOT NULL,
  estimated_delivery_start TIME NOT NULL,
  estimated_delivery_end TIME NOT NULL,
  selection_reason VARCHAR(500) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_allocations_factory_schedule (factory_id, schedule_id),
  KEY idx_allocations_factory_plot (factory_id, plot_id),
  CONSTRAINT fk_allocations_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_allocations_schedule
    FOREIGN KEY (schedule_id) REFERENCES harvest_schedules(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_allocations_farmer
    FOREIGN KEY (farmer_id) REFERENCES farmers(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_allocations_plot
    FOREIGN KEY (plot_id) REFERENCES plots(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedule_trips (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  schedule_id BIGINT UNSIGNED NOT NULL,
  allocation_id BIGINT UNSIGNED NOT NULL,
  plot_id BIGINT UNSIGNED NOT NULL,
  crew_id BIGINT UNSIGNED NOT NULL,
  vehicle_id BIGINT UNSIGNED NOT NULL,
  slot_id BIGINT UNSIGNED NOT NULL,
  trip_number INT UNSIGNED NOT NULL,
  quantity_kg INT UNSIGNED NOT NULL,
  harvest_start_time TIME NOT NULL,
  harvest_end_time TIME NOT NULL,
  delivery_start_time TIME NOT NULL,
  delivery_end_time TIME NOT NULL,
  vehicle_return_time TIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_trips_factory_schedule (factory_id, schedule_id),
  KEY idx_trips_factory_vehicle (factory_id, vehicle_id),
  KEY idx_trips_factory_crew (factory_id, crew_id),
  CONSTRAINT fk_trips_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_trips_schedule
    FOREIGN KEY (schedule_id) REFERENCES harvest_schedules(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_trips_allocation
    FOREIGN KEY (allocation_id) REFERENCES schedule_allocations(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_trips_plot
    FOREIGN KEY (plot_id) REFERENCES plots(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_trips_crew
    FOREIGN KEY (crew_id) REFERENCES harvesting_crews(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_trips_vehicle
    FOREIGN KEY (vehicle_id) REFERENCES transport_vehicles(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_trips_slot
    FOREIGN KEY (slot_id) REFERENCES delivery_slots(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;