-- MySQL dump 10.13  Distrib 8.4.13, for Linux (x86_64)
--
-- Host: localhost    Database: habbaty
-- ------------------------------------------------------
-- Server version	8.4.13

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `activity_logs`
--

DROP TABLE IF EXISTS `activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activity_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `actor_id` bigint unsigned DEFAULT NULL,
  `pharmacy_id` bigint unsigned DEFAULT NULL,
  `action` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `metadata` json DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `activity_logs_created_at_index` (`created_at`),
  KEY `activity_logs_pharmacy_id_index` (`pharmacy_id`),
  KEY `activity_logs_actor_id_foreign` (`actor_id`),
  CONSTRAINT `activity_logs_actor_id_foreign` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `activity_logs_pharmacy_id_foreign` FOREIGN KEY (`pharmacy_id`) REFERENCES `pharmacies` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_logs`
--

LOCK TABLES `activity_logs` WRITE;
/*!40000 ALTER TABLE `activity_logs` DISABLE KEYS */;
INSERT INTO `activity_logs` VALUES (5,5,4,'pharmacy.registered','{\"status\": \"review\"}','2026-12-16 20:28:48'),(6,6,5,'pharmacy.registered','{\"status\": \"review\"}','2026-12-16 20:34:12'),(7,NULL,NULL,'pharmacy.registered','{\"status\": \"review\"}','2026-12-16 20:55:36'),(8,NULL,NULL,'pharmacy.registered','{\"status\": \"review\"}','2026-12-16 20:56:35'),(9,NULL,NULL,'pharmacy.registered','{\"status\": \"review\"}','2026-12-16 20:57:13'),(10,NULL,NULL,'pharmacy.registered','{\"status\": \"review\"}','2026-12-16 20:59:34'),(11,NULL,NULL,'pharmacy.registered','{\"status\": \"review\"}','2026-12-16 21:01:59'),(12,NULL,NULL,'pharmacy.registered','{\"status\": \"review\"}','2026-12-16 21:07:07');
/*!40000 ALTER TABLE `activity_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `api_login_attempts`
--

DROP TABLE IF EXISTS `api_login_attempts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `api_login_attempts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `ip_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `attempted_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `api_login_attempts_ip_time_index` (`ip_hash`,`attempted_at`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `api_login_attempts`
--

LOCK TABLES `api_login_attempts` WRITE;
/*!40000 ALTER TABLE `api_login_attempts` DISABLE KEYS */;
INSERT INTO `api_login_attempts` VALUES (1,'12ca17b49af2289436f303e0166030a21e525d266e209267433801a8fd4071a0','2026-12-16 20:24:11'),(2,'12ca17b49af2289436f303e0166030a21e525d266e209267433801a8fd4071a0','2026-12-16 20:24:11'),(3,'12ca17b49af2289436f303e0166030a21e525d266e209267433801a8fd4071a0','2026-12-16 20:57:13'),(4,'12ca17b49af2289436f303e0166030a21e525d266e209267433801a8fd4071a0','2026-12-16 20:57:13'),(5,'12ca17b49af2289436f303e0166030a21e525d266e209267433801a8fd4071a0','2026-12-16 20:59:34'),(6,'12ca17b49af2289436f303e0166030a21e525d266e209267433801a8fd4071a0','2026-12-16 20:59:34'),(7,'12ca17b49af2289436f303e0166030a21e525d266e209267433801a8fd4071a0','2026-12-16 21:01:59'),(8,'12ca17b49af2289436f303e0166030a21e525d266e209267433801a8fd4071a0','2026-12-16 21:02:00'),(9,'12ca17b49af2289436f303e0166030a21e525d266e209267433801a8fd4071a0','2026-12-16 21:06:11'),(10,'12ca17b49af2289436f303e0166030a21e525d266e209267433801a8fd4071a0','2026-12-16 21:07:08');
/*!40000 ALTER TABLE `api_login_attempts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `api_tokens`
--

DROP TABLE IF EXISTS `api_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `api_tokens` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `token_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'web',
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `api_tokens_token_hash_unique` (`token_hash`),
  KEY `api_tokens_user_id_index` (`user_id`),
  KEY `api_tokens_expires_at_index` (`expires_at`),
  CONSTRAINT `api_tokens_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `api_tokens`
--

LOCK TABLES `api_tokens` WRITE;
/*!40000 ALTER TABLE `api_tokens` DISABLE KEYS */;
INSERT INTO `api_tokens` VALUES (10,5,'8739e3046c6ae1d543b7b6f245862fcbc365689ac79b0739206e36c3759bf031','web',NULL,'2027-01-15 20:28:48','2026-12-16 20:28:48','2026-12-16 20:28:48'),(11,6,'33083fc24b7b0d497674b517114d33038c84dd6c96f159d13065801a0a63db6e','web',NULL,'2027-01-15 20:34:12','2026-12-16 20:34:12','2026-12-16 20:34:12');
/*!40000 ALTER TABLE `api_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_codes`
--

DROP TABLE IF EXISTS `password_reset_codes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_codes` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned DEFAULT NULL,
  `email_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code_hash` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `attempts` tinyint unsigned NOT NULL DEFAULT '0',
  `expires_at` timestamp NOT NULL,
  `used_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `password_reset_email_created_index` (`email_hash`,`created_at`),
  KEY `password_reset_user_expires_index` (`user_id`,`expires_at`),
  CONSTRAINT `password_reset_codes_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_codes`
--

LOCK TABLES `password_reset_codes` WRITE;
/*!40000 ALTER TABLE `password_reset_codes` DISABLE KEYS */;
INSERT INTO `password_reset_codes` VALUES (7,NULL,'9d799363f971a0fd5cfc0496149995097de2868d160da4302df44847a38b08d5',NULL,0,'2026-12-16 21:11:39','2026-12-16 21:13:18','2026-12-16 21:11:39'),(8,NULL,'9d799363f971a0fd5cfc0496149995097de2868d160da4302df44847a38b08d5',NULL,0,'2026-12-16 21:13:18',NULL,'2026-12-16 21:13:18');
/*!40000 ALTER TABLE `password_reset_codes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pharmacies`
--

DROP TABLE IF EXISTS `pharmacies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pharmacies` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `owner_id` bigint unsigned NOT NULL,
  `name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `city` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(32) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `license_number` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `license_expires_at` date DEFAULT NULL,
  `plan` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Basic',
  `status` enum('review','active','suspended','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'review',
  `employees` smallint unsigned NOT NULL DEFAULT '0',
  `orders_this_month` int unsigned NOT NULL DEFAULT '0',
  `rating` decimal(3,2) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `pharmacies_owner_id_index` (`owner_id`),
  KEY `pharmacies_status_created_index` (`status`,`created_at`),
  CONSTRAINT `pharmacies_owner_id_foreign` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pharmacies`
--

LOCK TABLES `pharmacies` WRITE;
/*!40000 ALTER TABLE `pharmacies` DISABLE KEYS */;
INSERT INTO `pharmacies` VALUES (4,5,'Hassan',NULL,'0100000000000000',NULL,NULL,'Basic','review',0,0,NULL,'2026-12-16 20:28:48','2026-12-16 20:28:48'),(5,6,'DDDD',NULL,'3333333333333',NULL,NULL,'Basic','review',0,0,NULL,'2026-12-16 20:34:12','2026-12-16 20:34:12');
/*!40000 ALTER TABLE `pharmacies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(190) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('owner','pharmacist','staff') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pharmacist',
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `remember_token` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_phone_unique` (`phone`),
  UNIQUE KEY `users_email_unique` (`email`),
  KEY `users_role_index` (`role`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (5,'Mohamed',NULL,'0100000000000000','$2y$12$/5RUzlEIUKC.coJmWsPSHOQcNDQmnpFV3ijSzjpcb8ZENtrSIihAS','pharmacist',NULL,NULL,'2026-12-16 20:28:48','2026-12-16 20:28:48'),(6,'DDDD',NULL,'3333333333333','$2y$12$Vx3YDbYcNexTqz2BzDAB4uokhTO00VVGo483l..WTMc7zp5kqqsga','pharmacist',NULL,NULL,'2026-12-16 20:34:12','2026-12-16 20:34:12');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'habbaty'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-17 15:07:43
