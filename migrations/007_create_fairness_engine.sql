CREATE TABLE IF NOT EXISTS plot_fairness (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  plot_id BIGINT UNSIGNED NOT NULL,
  eligible_since DATE NULL,
  paused_days INT UNSIGNED NOT NULL DEFAULT 0,
  is_paused TINYINT(1) NOT NULL DEFAULT 0,
  paused_since DATE NULL,
  postponement_count INT UNSIGNED NOT NULL DEFAULT 0,
  last_postponement_date DATE NULL,
  last_confirmed_allocation_date DATE NULL,
  harvested_quantity_kg INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_plot_fairness_factory_plot (factory_id, plot_id),
  CONSTRAINT fk_plot_fairness_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_plot_fairness_plot
    FOREIGN KEY (plot_id) REFERENCES plots(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS scheduling_outcomes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  factory_id BIGINT UNSIGNED NOT NULL,
  schedule_id BIGINT UNSIGNED NULL,
  plot_id BIGINT UNSIGNED NOT NULL,
  scheduling_date DATE NOT NULL,
  outcome_type ENUM(
    'allocated',
    'partial_allocation',
    'postponed',
    'cancelled_by_factory',
    'farmer_unavailable',
    'ineligible'
  ) NOT NULL,
  allocated_quantity_kg INT UNSIGNED NOT NULL DEFAULT 0,
  postponement_reason VARCHAR(255) NULL,
  operational_score DECIMAL(6, 2) NULL,
  fairness_score DECIMAL(6, 2) NULL,
  final_priority DECIMAL(6, 2) NULL,
  postponement_date_key DATE GENERATED ALWAYS AS (
    CASE WHEN outcome_type = 'postponed' THEN scheduling_date ELSE NULL END
  ) STORED,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_outcomes_single_postponement_per_day (factory_id, plot_id, postponement_date_key),
  KEY idx_outcomes_factory_date (factory_id, scheduling_date, outcome_type),
  KEY idx_outcomes_factory_plot (factory_id, plot_id, scheduling_date),
  CONSTRAINT fk_outcomes_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_outcomes_schedule
    FOREIGN KEY (schedule_id) REFERENCES harvest_schedules(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT fk_outcomes_plot
    FOREIGN KEY (plot_id) REFERENCES plots(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fairness_settings (
  factory_id BIGINT UNSIGNED NOT NULL,
  waiting_weight DECIMAL(5, 2) NOT NULL DEFAULT 50.00,
  postponement_weight DECIMAL(5, 2) NOT NULL DEFAULT 30.00,
  allocation_need_weight DECIMAL(5, 2) NOT NULL DEFAULT 20.00,
  operational_priority_weight DECIMAL(5, 2) NOT NULL DEFAULT 60.00,
  fairness_priority_weight DECIMAL(5, 2) NOT NULL DEFAULT 40.00,
  aging_points_per_day DECIMAL(5, 2) NOT NULL DEFAULT 5.00,
  postponement_points DECIMAL(5, 2) NOT NULL DEFAULT 20.00,
  high_risk_waiting_days INT UNSIGNED NOT NULL DEFAULT 15,
  critical_risk_waiting_days INT UNSIGNED NOT NULL DEFAULT 20,
  high_risk_postponements INT UNSIGNED NOT NULL DEFAULT 3,
  critical_risk_postponements INT UNSIGNED NOT NULL DEFAULT 5,
  fairness_budget_percentage DECIMAL(5, 2) NOT NULL DEFAULT 20.00,
  updated_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (factory_id),
  CONSTRAINT fk_fairness_settings_factory
    FOREIGN KEY (factory_id) REFERENCES factories(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_fairness_settings_user
    FOREIGN KEY (updated_by) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE schedule_allocations
  ADD COLUMN operational_score DECIMAL(6, 2) NOT NULL DEFAULT 0.00 AFTER priority_score,
  ADD COLUMN waiting_days INT UNSIGNED NOT NULL DEFAULT 0 AFTER distance_score,
  ADD COLUMN waiting_score DECIMAL(6, 2) NOT NULL DEFAULT 0.00 AFTER waiting_days,
  ADD COLUMN postponement_count INT UNSIGNED NOT NULL DEFAULT 0 AFTER waiting_score,
  ADD COLUMN postponement_score DECIMAL(6, 2) NOT NULL DEFAULT 0.00 AFTER postponement_count,
  ADD COLUMN allocation_need_score DECIMAL(6, 2) NOT NULL DEFAULT 100.00 AFTER postponement_score,
  ADD COLUMN fairness_score DECIMAL(6, 2) NOT NULL DEFAULT 0.00 AFTER allocation_need_score,
  ADD COLUMN waiting_risk VARCHAR(20) NOT NULL DEFAULT 'normal' AFTER fairness_score,
  ADD COLUMN selection_pass VARCHAR(20) NOT NULL DEFAULT 'normal' AFTER waiting_risk;