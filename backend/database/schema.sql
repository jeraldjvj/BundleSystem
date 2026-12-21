-- MySQL Workbench Forward Engineering

SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0;
SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0;
SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

-- -----------------------------------------------------
-- Schema bundle_system
-- -----------------------------------------------------

-- -----------------------------------------------------
-- Schema bundle_system
-- -----------------------------------------------------
CREATE SCHEMA IF NOT EXISTS `bundle_system` DEFAULT CHARACTER SET utf8mb3 ;
USE `bundle_system` ;

-- -----------------------------------------------------
-- Table `bundle_system`.`bundle_model`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `bundle_system`.`bundle_model` (
  `bundle_model_id` INT NOT NULL AUTO_INCREMENT,
  `bundle_name` VARCHAR(45) NOT NULL,
  PRIMARY KEY (`bundle_model_id`),
  UNIQUE INDEX `bundle_model_id_UNIQUE` (`bundle_model_id` ASC) VISIBLE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb3;


-- -----------------------------------------------------
-- Table `bundle_system`.`project`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `bundle_system`.`project` (
  `project_id` INT NOT NULL AUTO_INCREMENT,
  `project_name` VARCHAR(60) NOT NULL,
  `start_date` DATE NOT NULL,
  `finish_date` DATE NULL,
  `status` VARCHAR(50) NULL DEFAULT 'active',
  `limiter_per_client` INT NOT NULL DEFAULT 0,
  `create_time` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`project_id`),
  UNIQUE INDEX `project_id_UNIQUE` (`project_id` ASC) VISIBLE)
ENGINE = InnoDB
AUTO_INCREMENT = 2
DEFAULT CHARACTER SET = utf8mb3;

-- -----------------------------------------------------
-- Table `bundle_system`.`project_device_available`
-- -----------------------------------------------------

CREATE TABLE `project_device_available` (
  `project_device_available_id` int NOT NULL AUTO_INCREMENT,
  `project_id` int NOT NULL,
  `smartphone_model_id` int NOT NULL,
  PRIMARY KEY (`project_device_available_id`),
  KEY `project_id_idx` (`project_id`),
  KEY `smartphone_model_id_idx` (`smartphone_model_id`),
  CONSTRAINT `project_id` FOREIGN KEY (`project_id`) REFERENCES `project` (`project_id`),
  CONSTRAINT `smartphone_model_id` FOREIGN KEY (`smartphone_model_id`) REFERENCES `smartphone_model` (`smartphone_model_id`))
ENGINE = InnoDB
DEFAULT CHARACTERSET = utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------
-- Table `bundle_system`.`user`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `bundle_system`.`user` (
  `user_id` BIGINT NOT NULL AUTO_INCREMENT,
  `mi_id` VARCHAR(10) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'active',
  `level_user` VARCHAR(45) NOT NULL DEFAULT 'field force',
  `create_time` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `failed_attempts` INT NOT NULL DEFAULT 0,
  `locked_until` TIMESTAMP NULL DEFAULT NULL,
  `must_change_password` TINYINT(1) NOT NULL DEFAULT 0,
  `token_version` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`user_id`),
  UNIQUE INDEX `password_hash_UNIQUE` (`password_hash` ASC) VISIBLE,
  UNIQUE INDEX `user_id_UNIQUE` (`user_id` ASC) VISIBLE,
  UNIQUE INDEX `mi_id_UNIQUE` (`mi_id` ASC) VISIBLE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb3;


-- -----------------------------------------------------
-- Table `bundle_system`.`bundle`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `bundle_system`.`bundle` (
  `bundle_id` INT NOT NULL AUTO_INCREMENT,
  `project_id` INT NOT NULL,
  `user_id` BIGINT NOT NULL,
  `serial_number` VARCHAR(50) NOT NULL,
  `bundle_model_id` INT NOT NULL,
  `create_time` TIMESTAMP NOT NULL,
  `status` VARCHAR(45) NOT NULL DEFAULT 'available',
  PRIMARY KEY (`bundle_id`, `project_id`, `user_id`, `bundle_model_id`),
  UNIQUE INDEX `serial_number_UNIQUE` (`serial_number` ASC) VISIBLE,
  UNIQUE INDEX `bundle_id_UNIQUE` (`bundle_id` ASC) VISIBLE,
  INDEX `fk_bundle_inventory_bundle1_idx` (`bundle_model_id` ASC) VISIBLE,
  INDEX `fk_bundle_user1_idx` (`user_id` ASC) VISIBLE,
  INDEX `fk_bundle_project1_idx` (`project_id` ASC) VISIBLE,
  CONSTRAINT `fk_bundle_inventory_bundle1`
    FOREIGN KEY (`bundle_model_id`)
    REFERENCES `bundle_system`.`bundle_model` (`bundle_model_id`),
  CONSTRAINT `fk_bundle_project1`
    FOREIGN KEY (`project_id`)
    REFERENCES `bundle_system`.`project` (`project_id`),
  CONSTRAINT `fk_bundle_user1`
    FOREIGN KEY (`user_id`)
    REFERENCES `bundle_system`.`user` (`user_id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb3;


-- -----------------------------------------------------
-- Table `bundle_system`.`smartphone_model`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `bundle_system`.`smartphone_model` (
  `smartphone_model_id` INT NOT NULL AUTO_INCREMENT,
  `product_id` VARCHAR(45) NOT NULL,
  `model_name` VARCHAR(50) NOT NULL,
  `sku_name` VARCHAR(200) NOT NULL,
  `ram` VARCHAR(5) NOT NULL,
  `rom` VARCHAR(5) NOT NULL,
  `color_eng` VARCHAR(45) NOT NULL,
  PRIMARY KEY (`smartphone_model_id`),
  UNIQUE INDEX `model_code_UNIQUE` (`product_id` ASC) VISIBLE,
  UNIQUE INDEX `smartphone_model_id_UNIQUE` (`smartphone_model_id` ASC) VISIBLE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb3;

-- -----------------------------------------------------
-- Table `bundle_system`.`distributor`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `bundle_system`.`distributor` (
  `distributor_id` INT NOT NULL,
  `distributor_name` VARCHAR(60) NOT NULL,
  PRIMARY KEY (`distributor_id`))
ENGINE = InnoDB;


-- -----------------------------------------------------
-- Table `bundle_system`.`smartphones_database`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `bundle_system`.`smartphones_database` (
  `smartphones_id` INT NOT NULL,
  `smartphone_model_id` INT NOT NULL,
  `tag_model` VARCHAR(45) NOT NULL,
  `imei_1` VARCHAR(45) NOT NULL,
  `distributor_id` INT NOT NULL,
  `status` VARCHAR(45) NOT NULL DEFAULT 'available',
  PRIMARY KEY (`smartphones_id`, `smartphone_model_id`, `distributor_id`),
  UNIQUE INDEX `smartphones_id_UNIQUE` (`smartphones_id` ASC) VISIBLE,
  UNIQUE INDEX `imei_1_UNIQUE` (`imei_1` ASC) VISIBLE,
  INDEX `fk_smartphones_database_smartphone_model1_idx` (`smartphone_model_id` ASC) VISIBLE,
  INDEX `fk_smartphones_database_distributor1_idx` (`distributor_id` ASC) VISIBLE,
  CONSTRAINT `fk_smartphones_database_smartphone_model1`
    FOREIGN KEY (`smartphone_model_id`)
    REFERENCES `bundle_system`.`smartphone_model` (`smartphone_model_id`),
  CONSTRAINT `fk_smartphones_database_distributor1`
    FOREIGN KEY (`distributor_id`)
    REFERENCES `bundle_system`.`distributor` (`distributor_id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb3;

-- -----------------------------------------------------
-- Table `bundle_system`.`bundle_delivered`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `bundle_system`.`bundle_delivered` (
  `bundle_delivered_id` INT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `bundle_id` INT NOT NULL,
  `smartphones_id` INT NOT NULL,
  `client_full_name` VARCHAR(120) NOT NULL,
  `client_ci` VARCHAR(20) NOT NULL,
  `client_phone` VARCHAR(45) NOT NULL,
  `client_picture` VARCHAR(255) NOT NULL,
  `create_time` TIMESTAMP NOT NULL,
  `store_code` VARCHAR(45) NOT NULL,
  `store_name` VARCHAR(70) NOT NULL,
  PRIMARY KEY (`bundle_delivered_id`, `user_id`, `bundle_id`, `smartphones_id`),
  UNIQUE INDEX `bundle_delivered_id_UNIQUE` (`bundle_delivered_id` ASC) VISIBLE,
  INDEX `fk_project_content_bundle1_idx` (`bundle_id` ASC) VISIBLE,
  INDEX `fk_bundle_delivered_smartphones_database1_idx` (`smartphones_id` ASC) VISIBLE,
  INDEX `fk_bundle_delivered_user1_idx` (`user_id` ASC) VISIBLE,
  CONSTRAINT `fk_bundle_delivered_smartphones_database1`
    FOREIGN KEY (`smartphones_id`)
    REFERENCES `bundle_system`.`smartphones_database` (`smartphones_id`),
  CONSTRAINT `fk_bundle_delivered_user1`
    FOREIGN KEY (`user_id`)
    REFERENCES `bundle_system`.`user` (`user_id`),
  CONSTRAINT `fk_project_content_bundle1`
    FOREIGN KEY (`bundle_id`)
    REFERENCES `bundle_system`.`bundle` (`bundle_id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb3;


-- -----------------------------------------------------
-- Table `bundle_system`.`stores`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `bundle_system`.`stores` (
  `store_code` VARCHAR(45) NOT NULL,
  `user_id` BIGINT NOT NULL,
  `store_name` VARCHAR(70) NOT NULL,
  `city` VARCHAR(45) NOT NULL,
  `capacity` int NOT NULL,
  `category` enum('S','A','B','C','D') NOT NULL,
  PRIMARY KEY (`store_code`, `user_id`),
  UNIQUE INDEX `store_code_UNIQUE` (`store_code` ASC) VISIBLE,
  INDEX `fk_stores_user1_idx` (`user_id` ASC) VISIBLE,
  CONSTRAINT `fk_stores_user1`
    FOREIGN KEY (`user_id`)
    REFERENCES `bundle_system`.`user` (`user_id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb3;


-- -----------------------------------------------------
-- Table `bundle_system`.`user_profile`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `bundle_system`.`user_profile` (
  `profile_id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `first_name` VARCHAR(50) NOT NULL,
  `last_name` VARCHAR(60) NOT NULL,
  `role_title` VARCHAR(45) NOT NULL,
  `department_area` varchar(45) NOT NULL DEFAULT 'smartphones',
  `date_of_birth` DATE NOT NULL,
  `city` VARCHAR(45) NOT NULL,
  `head_in_charge` VARCHAR(200) NOT NULL,
  `profile_picture` VARCHAR(255) NULL DEFAULT NULL,
  PRIMARY KEY (`profile_id`, `user_id`),
  UNIQUE INDEX `profile_id_UNIQUE` (`profile_id` ASC) VISIBLE,
  INDEX `fk_user_profile_user_idx` (`user_id` ASC) VISIBLE,
  CONSTRAINT `fk_user_profile_user`
    FOREIGN KEY (`user_id`)
    REFERENCES `bundle_system`.`user` (`user_id`)
    ON DELETE CASCADE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb3;


-- -----------------------------------------------------
-- Table `bundle_system`.`transfer_history`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `bundle_system`.`transfer_history` (
  `transfer_history_id` INT NOT NULL,
  `bundle_id` INT NOT NULL,
  `manager_user_id` BIGINT NOT NULL,
  `old_user_id` BIGINT NOT NULL,
  `new_user_id` BIGINT NOT NULL,
  `create_time` TIMESTAMP NOT NULL,
  `status` VARCHAR(45) NOT NULL,
  PRIMARY KEY (`transfer_history_id`, `bundle_id`),
  INDEX `fk_transfer_history_bundle1_idx` (`bundle_id` ASC) VISIBLE,
  CONSTRAINT `fk_transfer_history_bundle1`
    FOREIGN KEY (`bundle_id`)
    REFERENCES `bundle_system`.`bundle` (`bundle_id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION)
ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table `bundle_system`.`sales`
-- -----------------------------------------------------

CREATE TABLE `sales` (
  `sales_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `store_code` varchar(45) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci NOT NULL,
  `imei_1` varchar(45) NOT NULL,
  `product_id` varchar(45) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci NOT NULL DEFAULT '0',
  `distributor_name` varchar(45) NOT NULL DEFAULT 'No distributor',
  `status` varchar(45) NOT NULL DEFAULT 'Valido',
  `creation_time` timestamp NOT NULL,
  PRIMARY KEY (`sales_id`),
  KEY `user_id_idx` (`user_id`),
  KEY `store_code_idx` (`store_code`),
  KEY `product_id_idx` (`product_id`),
  CONSTRAINT `fk_product_id` FOREIGN KEY (`product_id`) REFERENCES `smartphone_model` (`product_id`),
  CONSTRAINT `fk_store_code` FOREIGN KEY (`store_code`) REFERENCES `stores` (`store_code`),
  CONSTRAINT `saler_user_id` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `bundle_system`.`stores_by_seller`
-- -----------------------------------------------------

CREATE TABLE `stores_by_seller` (
  `stores_by_seller_id` bigint NOT NULL,
  `store_code` varchar(45) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci NOT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`stores_by_seller_id`),
  KEY `user_id_idx` (`user_id`),
  KEY `store_code_idx` (`store_code`),
  CONSTRAINT `store_code` FOREIGN KEY (`store_code`) REFERENCES `stores` (`store_code`),
  CONSTRAINT `user_id` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------
-- Table `bundle_system`.`brand`
-- -----------------------------------------------------

CREATE TABLE `brand` (
  `brand_id` int NOT NULL,
  `brand_name` varchar(45) NOT NULL,
  `logo` varchar(255) NOT NULL,
  PRIMARY KEY (`brand_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------
-- Table `bundle_system`.`brand_model`
-- -----------------------------------------------------

CREATE TABLE `brand_model` (
  `brand_model_id` bigint NOT NULL,
  `brand_model_name` varchar(45) NOT NULL,
  `brand_id` int NOT NULL,
  `level` varchar(45) NOT NULL,
  `status` varchar(45) NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (`brand_model_id`),
  KEY `fk_brand_id_idx` (`brand_id`),
  CONSTRAINT `fk_brand_id` FOREIGN KEY (`brand_id`) REFERENCES `brand` (`brand_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------
-- Table `bundle_system`.`capa_stores`
-- -----------------------------------------------------

CREATE TABLE `capa_stores` (
  `capa_stores_id` int NOT NULL,
  `user_id` bigint NOT NULL,
  `store_code` varchar(45) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci NOT NULL,
  `best_brand` varchar(45) NOT NULL,
  `status` varchar(45) NOT NULL,
  PRIMARY KEY (`capa_stores_id`),
  KEY `fk_capa_user_id_idx` (`user_id`),
  KEY `fk_capa_store_code_idx` (`store_code`),
  CONSTRAINT `fk_capa_store_code` FOREIGN KEY (`store_code`) REFERENCES `stores` (`store_code`),
  CONSTRAINT `fk_capa_user_id` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------
-- Table `bundle_system`.`capa_database`
-- -----------------------------------------------------

CREATE TABLE `capa_database` (
  `capa_database_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `brand_model_id` bigint NOT NULL,
  `capa_stores_id` int NOT NULL,
  `qty_sales` int NOT NULL DEFAULT '0',
  `date` TIMESTAMP NOT NULL,
  `week` int NOT NULL,
  `year` year NOT NULL,
  PRIMARY KEY (`capa_database_id`),
  KEY `fk_brand_model_id_idx` (`brand_model_id`),
  KEY `fk_capa_stores_id_idx` (`capa_stores_id`),
  KEY `fk_capa_user_id_idx` (`user_id`),
  CONSTRAINT `fk_brand_model_id` FOREIGN KEY (`brand_model_id`) REFERENCES `brand_model` (`brand_model_id`),
  CONSTRAINT `fk_capa_stores_id` FOREIGN KEY (`capa_stores_id`) REFERENCES `capa_stores` (`capa_stores_id`),
  CONSTRAINT `fk_capa_user_idx` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `bundle_system`.`stores_in_route`
-- -----------------------------------------------------

CREATE TABLE `stores_in_route` (
  `stores_in_route_id` int NOT NULL AUTO_INCREMENT,
  `store_code` varchar(45) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci NOT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`stores_in_route_id`),
  KEY `store_code_fkr_idx` (`store_code`),
  KEY `user_id_fkr_idx` (`user_id`),
  CONSTRAINT `store_code_fkr` FOREIGN KEY (`store_code`) REFERENCES `stores` (`store_code`),
  CONSTRAINT `user_id_fkr` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `bundle_system`.`monthly_target`
-- -----------------------------------------------------
CREATE TABLE `monthly_target` (
  `monthly_target_id` int NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `month` int NOT NULL,
  `target` int NOT NULL,
  `area` varchar(45) NOT NULL,
  PRIMARY KEY (`monthly_target_id`),
  KEY `user_id_fk_tgt_idx` (`user_id`),
  CONSTRAINT `user_id_fk_tgt` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------
-- Table `bundle_system`.`aiot_model`
-- -----------------------------------------------------
CREATE TABLE `aiot_model` (
  `aiot_model_id` int NOT NULL AUTO_INCREMENT,
  `product_id` varchar(45) NOT NULL,
  `name_model` varchar(80) NOT NULL,
  `box_code` varchar(45) NOT NULL,
  PRIMARY KEY (`aiot_model_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------
-- Table `bundle_system`.`st2_database`
-- -----------------------------------------------------
CREATE TABLE `st2_database` (
  `st2_database_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `stores_aiot_id` int NOT NULL,
  `aiot_model_id` int NOT NULL,
  `qty` int NOT NULL,
  `create_time` timestamp NOT NULL,
  `photo_evidence` varchar(255) NOT NULL,
  PRIMARY KEY (`st2_database_id`),
  KEY `user_id_fk_st2_idx` (`user_id`),
  KEY `aiot_model_id_fk_st2_idx` (`aiot_model_id`),
  KEY `stores_aiot_id_fk_st2_idx` (`stores_aiot_id`),
  CONSTRAINT `aiot_model_id_fk_st2` FOREIGN KEY (`aiot_model_id`) REFERENCES `aiot_model` (`aiot_model_id`),
  CONSTRAINT `stores_aiot_id_fk_st2` FOREIGN KEY (`stores_aiot_id`) REFERENCES `stores_aiot` (`stores_aiot_id`),
  CONSTRAINT `user_id_fk_st2` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------
-- Table `bundle_system`.`stores_aiot`
-- -----------------------------------------------------
CREATE TABLE `stores_aiot` (
  `stores_aiot_id` int NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `store_name` varchar(80) NOT NULL,
  `city` varchar(45) NOT NULL,
  `capacity` int DEFAULT NULL,
  `category` enum('S','A','B','C','D') DEFAULT NULL,
  `best_model` varchar(60) DEFAULT NULL,
  PRIMARY KEY (`stores_aiot_id`),
  KEY `user_id_fk_stores_aiot_idx` (`user_id`),
  CONSTRAINT `user_id_fk_stores_aiot` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;


SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS;
