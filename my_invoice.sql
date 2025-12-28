/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19-11.5.2-MariaDB, for debian-linux-gnu (x86_64)
--
-- Host: localhost    Database: my_invoice
-- ------------------------------------------------------
-- Server version	11.5.2-MariaDB-ubu2404

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*M!100616 SET @OLD_NOTE_VERBOSITY=@@NOTE_VERBOSITY, NOTE_VERBOSITY=0 */;

--
-- Table structure for table `Article`
--

DROP TABLE IF EXISTS `Article`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `Article` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nom` varchar(255) NOT NULL,
  `code` varchar(50) NOT NULL,
  `unite` enum('unite','heure','kg','lot','service') NOT NULL,
  `prix_unitaire` decimal(10,2) NOT NULL,
  `tva` decimal(5,2) NOT NULL,
  `actif` tinyint(4) NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `updated_at` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6),
  `clientId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_0b4310121d8095ffb2f17e33314` (`clientId`),
  CONSTRAINT `FK_0b4310121d8095ffb2f17e33314` FOREIGN KEY (`clientId`) REFERENCES `Client` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Article`
--

LOCK TABLES `Article` WRITE;
/*!40000 ALTER TABLE `Article` DISABLE KEYS */;
INSERT INTO `Article` VALUES
(1,'Widget A','W-A-001','unite',12.50,20.00,1,'2025-12-08 11:12:13.414709','2025-12-08 11:12:13.414709',NULL),
(2,'Widget B','W-A-002','unite',13.50,20.00,1,'2025-12-08 11:14:32.859245','2025-12-08 11:14:32.859245',NULL),
(3,'Laptop Dell XPS 15','DELL-XPS-15','service',1299.99,20.00,1,'2025-12-08 22:38:33.443298','2025-12-08 22:38:33.443298',NULL),
(4,'Widget C','W-A-003','unite',14.50,20.00,1,'2025-12-09 08:22:55.994886','2025-12-09 08:22:55.994886',NULL);
/*!40000 ALTER TABLE `Article` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Client`
--

DROP TABLE IF EXISTS `Client`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `Client` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nom` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `editeur_facture` tinyint(4) NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `updated_at` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_52a680558a223b6d56df62bbac` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Client`
--

LOCK TABLES `Client` WRITE;
/*!40000 ALTER TABLE `Client` DISABLE KEYS */;
INSERT INTO `Client` VALUES
(1,'Bollore','contact@bollore.com',1,'2025-12-09 08:04:43.292069','2025-12-09 08:04:43.292069');
/*!40000 ALTER TABLE `Client` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ClientUser`
--

DROP TABLE IF EXISTS `ClientUser`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `ClientUser` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `role` enum('Admin','Utilisateur') NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `clientId` int(11) DEFAULT NULL,
  `userId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_1dcfb48b15415d4fdfbffb01622` (`clientId`),
  KEY `FK_8121b50d2ed19bd6c9b3ea22ad3` (`userId`),
  CONSTRAINT `FK_1dcfb48b15415d4fdfbffb01622` FOREIGN KEY (`clientId`) REFERENCES `Client` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_8121b50d2ed19bd6c9b3ea22ad3` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ClientUser`
--

LOCK TABLES `ClientUser` WRITE;
/*!40000 ALTER TABLE `ClientUser` DISABLE KEYS */;
INSERT INTO `ClientUser` VALUES
(1,'Admin','2025-12-09 08:10:58.866776',1,1);
/*!40000 ALTER TABLE `ClientUser` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Compte`
--

DROP TABLE IF EXISTS `Compte`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `Compte` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `destinataire_facture` varchar(255) NOT NULL,
  `siret` varchar(14) NOT NULL,
  `raison_sociale` varchar(255) NOT NULL,
  `adresse_ligne1` varchar(255) NOT NULL,
  `adresse_ligne2` varchar(255) DEFAULT NULL,
  `code_postal` varchar(20) NOT NULL,
  `ville` varchar(100) NOT NULL,
  `pays` varchar(100) NOT NULL,
  `commentaire` text DEFAULT NULL,
  `actif` tinyint(4) NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `updated_at` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6),
  `clientId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_0c097da858825bf5bdcc2b199b0` (`clientId`),
  CONSTRAINT `FK_0c097da858825bf5bdcc2b199b0` FOREIGN KEY (`clientId`) REFERENCES `Client` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Compte`
--

LOCK TABLES `Compte` WRITE;
/*!40000 ALTER TABLE `Compte` DISABLE KEYS */;
/*!40000 ALTER TABLE `Compte` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Conditions`
--

DROP TABLE IF EXISTS `Conditions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `Conditions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `description` text NOT NULL,
  `factureId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_db786da17ca34c92c437b8585cb` (`factureId`),
  CONSTRAINT `FK_db786da17ca34c92c437b8585cb` FOREIGN KEY (`factureId`) REFERENCES `Facture` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Conditions`
--

LOCK TABLES `Conditions` WRITE;
/*!40000 ALTER TABLE `Conditions` DISABLE KEYS */;
/*!40000 ALTER TABLE `Conditions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ContactCompte`
--

DROP TABLE IF EXISTS `ContactCompte`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `ContactCompte` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nom` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `telephone` varchar(50) NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `compteId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_6641f508e9c4da7f61331b94ed2` (`compteId`),
  CONSTRAINT `FK_6641f508e9c4da7f61331b94ed2` FOREIGN KEY (`compteId`) REFERENCES `Compte` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ContactCompte`
--

LOCK TABLES `ContactCompte` WRITE;
/*!40000 ALTER TABLE `ContactCompte` DISABLE KEYS */;
/*!40000 ALTER TABLE `ContactCompte` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `EventLog`
--

DROP TABLE IF EXISTS `EventLog`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `EventLog` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `entity_type` enum('Facture','Article','Compte','PDF','Paiement') NOT NULL,
  `entity_id` int(11) NOT NULL,
  `action` enum('create','update','finalize','publish','cancel','download','pay') NOT NULL,
  `details` text DEFAULT NULL,
  `timestamp` datetime NOT NULL,
  `clientId` int(11) DEFAULT NULL,
  `userId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_103a97ed0c0812bc58aa824dbcb` (`clientId`),
  KEY `FK_2d99fae6499dfe2ef956fc714fa` (`userId`),
  CONSTRAINT `FK_103a97ed0c0812bc58aa824dbcb` FOREIGN KEY (`clientId`) REFERENCES `Client` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_2d99fae6499dfe2ef956fc714fa` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `EventLog`
--

LOCK TABLES `EventLog` WRITE;
/*!40000 ALTER TABLE `EventLog` DISABLE KEYS */;
/*!40000 ALTER TABLE `EventLog` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `FacturXMeta`
--

DROP TABLE IF EXISTS `FacturXMeta`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `FacturXMeta` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `profil` enum('BASIC','EN16931') NOT NULL,
  `json` text NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `factureId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_d8603e78f59ee140517d5a4ce45` (`factureId`),
  CONSTRAINT `FK_d8603e78f59ee140517d5a4ce45` FOREIGN KEY (`factureId`) REFERENCES `Facture` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `FacturXMeta`
--

LOCK TABLES `FacturXMeta` WRITE;
/*!40000 ALTER TABLE `FacturXMeta` DISABLE KEYS */;
/*!40000 ALTER TABLE `FacturXMeta` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Facture`
--

DROP TABLE IF EXISTS `Facture`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `Facture` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `numero_facture` varchar(50) NOT NULL,
  `type` enum('avoir','facture') NOT NULL,
  `etat` enum('brouillon','finalise','publie','annule') NOT NULL,
  `moyen_paiement` enum('cheque','virement','carte','autre') NOT NULL,
  `date_emission` datetime NOT NULL,
  `publish_date` datetime DEFAULT NULL,
  `paid_status` enum('non_paye','partiellement_paye','paye') NOT NULL,
  `paid_date` datetime DEFAULT NULL,
  `total_ht` decimal(12,2) NOT NULL,
  `total_tva` decimal(12,2) NOT NULL,
  `total_ttc` decimal(12,2) NOT NULL,
  `devise` varchar(10) NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `updated_at` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6),
  `clientId` int(11) DEFAULT NULL,
  `compteId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_797a933ba5338b4db59898f619` (`numero_facture`),
  KEY `FK_7a2c1886f3bd2f38337e78f680b` (`clientId`),
  KEY `FK_aca031a31898905a8e9f5eece77` (`compteId`),
  CONSTRAINT `FK_7a2c1886f3bd2f38337e78f680b` FOREIGN KEY (`clientId`) REFERENCES `Client` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_aca031a31898905a8e9f5eece77` FOREIGN KEY (`compteId`) REFERENCES `Compte` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Facture`
--

LOCK TABLES `Facture` WRITE;
/*!40000 ALTER TABLE `Facture` DISABLE KEYS */;
INSERT INTO `Facture` VALUES
(1,'F-2025-001','facture','brouillon','cheque','2025-12-08 11:00:00',NULL,'non_paye',NULL,1000.00,200.00,1200.00,'EUR','2025-12-08 11:18:14.223345','2025-12-08 11:18:14.223345',NULL,NULL),
(2,'F-2025-002','facture','brouillon','cheque','2025-12-08 11:00:00',NULL,'non_paye',NULL,1000.00,200.00,1200.00,'EUR','2025-12-08 14:44:17.843181','2025-12-08 14:44:17.843181',NULL,NULL),
(3,'F-2025-003','facture','brouillon','cheque','2025-12-08 11:00:00',NULL,'non_paye',NULL,1200.00,200.00,1400.00,'EUR','2025-12-08 14:55:19.291430','2025-12-08 14:55:19.291430',NULL,NULL),
(4,'F-2025-004','facture','brouillon','cheque','2025-12-08 11:00:00',NULL,'non_paye',NULL,1300.00,200.00,1500.00,'EUR','2025-12-08 14:55:56.058169','2025-12-08 14:55:56.058169',NULL,NULL),
(6,'F-2025-005','facture','brouillon','cheque','2025-12-08 12:00:00',NULL,'non_paye',NULL,1400.00,200.00,1600.00,'EUR','2025-12-08 15:03:00.794654','2025-12-08 15:03:00.794654',NULL,NULL),
(10,'F-2025-006','facture','brouillon','cheque','2025-12-08 12:00:00',NULL,'non_paye',NULL,1700.00,20.00,1900.00,'EUR','2025-12-08 15:20:55.174434','2025-12-08 15:20:55.174434',NULL,NULL),
(11,'F-2025-007','facture','brouillon','cheque','2025-12-08 11:00:00',NULL,'non_paye',NULL,1300.00,20.00,1500.00,'EUR','2025-12-08 15:47:31.428743','2025-12-08 15:47:31.428743',NULL,NULL),
(12,'F-2025-008','facture','brouillon','cheque','2025-12-08 12:00:00',NULL,'non_paye',NULL,1400.00,20.00,1600.00,'EUR','2025-12-08 15:48:25.816423','2025-12-08 15:48:25.816423',NULL,NULL),
(14,'F-2025-009','facture','brouillon','cheque','2025-12-06 11:00:00',NULL,'non_paye',NULL,1400.00,200.00,1600.00,'EUR','2025-12-09 08:20:59.199633','2025-12-09 08:20:59.199633',NULL,NULL);
/*!40000 ALTER TABLE `Facture` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `FactureArticle`
--

DROP TABLE IF EXISTS `FactureArticle`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `FactureArticle` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `description` text NOT NULL,
  `quantite` decimal(12,3) NOT NULL,
  `prix_unitaire` decimal(10,2) NOT NULL,
  `tva` decimal(5,2) NOT NULL,
  `total_ligne_ht` decimal(12,2) NOT NULL,
  `total_ligne_tva` decimal(12,2) NOT NULL,
  `total_ligne_ttc` decimal(12,2) NOT NULL,
  `factureId` int(11) DEFAULT NULL,
  `articleId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_689c8aa9eaebc0c21ee873a61e7` (`factureId`),
  KEY `FK_aec0f0801be35396352771211c1` (`articleId`),
  CONSTRAINT `FK_689c8aa9eaebc0c21ee873a61e7` FOREIGN KEY (`factureId`) REFERENCES `Facture` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_aec0f0801be35396352771211c1` FOREIGN KEY (`articleId`) REFERENCES `Article` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `FactureArticle`
--

LOCK TABLES `FactureArticle` WRITE;
/*!40000 ALTER TABLE `FactureArticle` DISABLE KEYS */;
/*!40000 ALTER TABLE `FactureArticle` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `HistoriqueArticle`
--

DROP TABLE IF EXISTS `HistoriqueArticle`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `HistoriqueArticle` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `description` text NOT NULL,
  `date` datetime NOT NULL,
  `articleId` int(11) DEFAULT NULL,
  `userId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_d13647bf560ea03e71d68b4e8d8` (`articleId`),
  KEY `FK_d095200b2817139c103ee4b302b` (`userId`),
  CONSTRAINT `FK_d095200b2817139c103ee4b302b` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `FK_d13647bf560ea03e71d68b4e8d8` FOREIGN KEY (`articleId`) REFERENCES `Article` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `HistoriqueArticle`
--

LOCK TABLES `HistoriqueArticle` WRITE;
/*!40000 ALTER TABLE `HistoriqueArticle` DISABLE KEYS */;
/*!40000 ALTER TABLE `HistoriqueArticle` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `PDF`
--

DROP TABLE IF EXISTS `PDF`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `PDF` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `chemin_fichier` varchar(255) NOT NULL,
  `hash_sha256` varchar(64) NOT NULL,
  `version` int(11) NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `factureId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_58fab1d3d3c536cbd92fbd38476` (`factureId`),
  CONSTRAINT `FK_58fab1d3d3c536cbd92fbd38476` FOREIGN KEY (`factureId`) REFERENCES `Facture` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `PDF`
--

LOCK TABLES `PDF` WRITE;
/*!40000 ALTER TABLE `PDF` DISABLE KEYS */;
/*!40000 ALTER TABLE `PDF` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Paiement`
--

DROP TABLE IF EXISTS `Paiement`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `Paiement` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` datetime NOT NULL,
  `moyen` enum('cheque','virement','carte','autre') NOT NULL,
  `montant` decimal(12,2) NOT NULL,
  `reference` varchar(100) NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `factureId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_295fba581cf226c67274ead4e2f` (`factureId`),
  CONSTRAINT `FK_295fba581cf226c67274ead4e2f` FOREIGN KEY (`factureId`) REFERENCES `Facture` (`id`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Paiement`
--

LOCK TABLES `Paiement` WRITE;
/*!40000 ALTER TABLE `Paiement` DISABLE KEYS */;
/*!40000 ALTER TABLE `Paiement` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `User`
--

DROP TABLE IF EXISTS `User`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `User` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `prenom` varchar(255) NOT NULL,
  `nom` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `actif` tinyint(4) NOT NULL DEFAULT 1,
  `created_at` datetime(6) NOT NULL DEFAULT current_timestamp(6),
  `updated_at` datetime(6) NOT NULL DEFAULT current_timestamp(6) ON UPDATE current_timestamp(6),
  `is_saas_admin` tinyint(4) NOT NULL DEFAULT 0,
  `current_hashed_refresh_token` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_4a257d2c9837248d70640b3e36` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `User`
--

LOCK TABLES `User` WRITE;
/*!40000 ALTER TABLE `User` DISABLE KEYS */;
INSERT INTO `User` VALUES
(1,'Alice','Smith','alice@example.com','$2a$10$qBIWKMZSmHSbOmP3/WAKLuRFH01d0Rk5apK6taqmMZAsm/t/zNc5G',1,'2025-12-08 14:29:27.000000','2025-12-09 13:54:27.000000',0,'$2a$10$qKmU2Zjs7orkDGaqPjYFxe61/KR9oyH/QLex5jJSZkTLvhhbjWf9C');
/*!40000 ALTER TABLE `User` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `migrations`
--

DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `migrations` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `timestamp` bigint(20) NOT NULL,
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `migrations`
--

LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` VALUES
(1,1765116433186,'InitSchema1765116433186'),
(2,1765188740028,'CreateTables1765188740028'),
(3,1765203060337,'AddMissingUserColumns1765203060337');
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;

-- Dump completed on 2025-12-09 16:06:23