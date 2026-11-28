-- Tabla de modelos de smartphone disponibles por proyecto
-- Define qué modelos se pueden entregar dentro de cada proyecto
CREATE TABLE IF NOT EXISTS `bundle_system`.`project_device_available` (
  `project_device_available_id` INT NOT NULL AUTO_INCREMENT,
  `project_id` INT NOT NULL,
  `smartphone_model_id` INT NOT NULL,
  `create_time` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`project_device_available_id`),
  UNIQUE INDEX `project_model_UNIQUE` (`project_id` ASC, `smartphone_model_id` ASC),
  INDEX `fk_pda_smartphone_model_idx` (`smartphone_model_id` ASC),
  CONSTRAINT `fk_pda_project`
    FOREIGN KEY (`project_id`)
    REFERENCES `bundle_system`.`project` (`project_id`)
    ON DELETE CASCADE
    ON UPDATE NO ACTION,
  CONSTRAINT `fk_pda_smartphone_model`
    FOREIGN KEY (`smartphone_model_id`)
    REFERENCES `bundle_system`.`smartphone_model` (`smartphone_model_id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb3;
