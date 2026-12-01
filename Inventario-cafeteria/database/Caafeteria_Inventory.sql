-- MySQL dump 10.13  Distrib 8.0.26, for Win64 (x86_64)
--
-- Host: localhost    Database: cafeteria_inventory
-- ------------------------------------------------------
-- Server version	8.0.26

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `alerts`
--

DROP TABLE IF EXISTS `alerts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `alerts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `stock_at_detection` int NOT NULL,
  `min_stock` int NOT NULL,
  `resolved` tinyint(1) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `alerts_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `alerts`
--

LOCK TABLES `alerts` WRITE;
/*!40000 ALTER TABLE `alerts` DISABLE KEYS */;
INSERT INTO `alerts` VALUES (1,26,3,200,1,'2026-11-20 21:14:10'),(2,29,200,200,1,'2026-11-20 21:14:46'),(3,1,1,20,1,'2026-11-20 21:56:23'),(4,21,2,5,1,'2026-11-21 11:15:14'),(5,44,9,10,1,'2026-11-21 18:11:19'),(6,44,7,10,1,'2026-11-21 18:20:30'),(7,26,100,200,1,'2026-11-21 18:37:29'),(8,16,5,8,1,'2026-11-26 21:35:56');
/*!40000 ALTER TABLE `alerts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `movements`
--

DROP TABLE IF EXISTS `movements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `movements` (
  `id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `type` enum('inflow','outflow') NOT NULL,
  `quantity` int NOT NULL,
  `reason` varchar(160) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `movements_ibfk_1` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `movements`
--

LOCK TABLES `movements` WRITE;
/*!40000 ALTER TABLE `movements` DISABLE KEYS */;
INSERT INTO `movements` VALUES (1,29,'outflow',600,'Waste / expiry','2026-11-20 21:14:46'),(2,26,'inflow',400,'Restock purchase','2026-11-20 21:15:36'),(3,1,'outflow',99,'Waste / expiry','2026-11-20 21:56:23'),(4,21,'outflow',23,'Waste / expiry','2026-11-21 11:15:14'),(5,44,'inflow',32,'Restock purchase','2026-11-21 18:12:07'),(6,44,'inflow',30,'Restock purchase','2026-11-21 18:21:20'),(7,26,'outflow',100,'Morning shift','2026-11-21 18:36:23'),(8,26,'outflow',100,NULL,'2026-11-21 18:36:48'),(9,26,'inflow',100,NULL,'2026-11-21 18:36:57'),(10,26,'inflow',100,NULL,'2026-11-21 18:37:40'),(11,16,'outflow',20,'Waste / expiry','2026-11-26 21:35:56'),(12,1,'inflow',20,'Restock purchase','2026-11-26 21:36:19'),(13,16,'inflow',30,'Restock purchase','2026-11-26 21:36:45');
/*!40000 ALTER TABLE `movements` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `category` varchar(60) DEFAULT NULL,
  `unit` varchar(20) DEFAULT NULL,
  `cost_price` decimal(10,2) DEFAULT '0.00',
  `current_stock` int NOT NULL DEFAULT '0',
  `min_stock` int NOT NULL DEFAULT '0',
  `supplier_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `supplier_id` (`supplier_id`),
  CONSTRAINT `products_ibfk_1` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=45 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,'American Coffee','Beverage','cup',12.00,60,20,1),(2,'Double Espresso','Beverage','cup',18.00,80,15,1),(3,'Cappuccino','Beverage','cup',24.00,70,15,1),(4,'Caffè Latte','Beverage','cup',22.00,75,15,1),(5,'Macchiato','Beverage','cup',20.00,60,10,1),(6,'Mocha','Beverage','cup',28.00,50,10,1),(7,'Butter Croissant','Pastry','piece',18.00,40,10,2),(8,'Blueberry Muffin','Pastry','piece',22.00,35,10,2),(9,'Cinnamon Roll','Pastry','piece',25.00,30,8,2),(10,'Chocolate Cookie','Pastry','piece',15.00,60,15,2),(11,'Cheesecake','Pastry','piece',45.00,20,5,2),(12,'Brownie','Pastry','piece',28.00,35,8,2),(13,'Whole Milk','Dairy','liter',22.00,50,10,3),(14,'Lactose-Free Milk','Dairy','liter',24.00,45,10,3),(15,'Oat Milk','Dairy','liter',45.00,30,8,3),(16,'Almond Milk','Dairy','liter',50.00,35,8,3),(17,'Whipping Cream','Dairy','liter',65.00,20,5,3),(18,'Cream Cheese','Dairy','kg',95.00,15,5,3),(19,'Strawberry Smoothie','Beverage','cup',55.00,20,5,4),(20,'Mango Pie','Pastry','kg',35.00,15,4,4),(21,'Banana Split','Pastry','piece',18.00,80,5,4),(22,'Avocado Smoothie','Beverage','cup',45.00,18,5,4),(23,'Orange Juice','Beverage','glass',30.00,25,5,4),(24,'Green Smoothie','Beverage','glass',40.00,20,5,4),(25,'8oz Paper Cup','Packaging','piece',1.50,1000,200,5),(26,'12oz Paper Cup','Packaging','piece',3.00,200,100,5),(27,'16oz Paper Cup','Packaging','piece',2.50,600,150,5),(28,'Paper Straw','Packaging','piece',0.50,2000,500,5),(29,'12oz Plastic Lid','Packaging','piece',1.00,699,200,5),(30,'Takeaway Box','Packaging','piece',3.50,300,50,5),(31,'Vanilla Syrup','Sweetener','liter',85.00,15,3,6),(32,'Caramel Syrup','Sweetener','liter',85.00,15,3,6),(33,'Hazelnut Syrup','Sweetener','liter',90.00,12,3,6),(34,'Chocolate Sauce','Sweetener','liter',75.00,18,5,6),(35,'Honey','Sweetener','jar',110.00,10,3,6),(36,'Strawberry Jam','Sweetener','jar',60.00,20,5,6),(37,'Earl Grey Tea','Beverage','cup',15.00,50,10,7),(38,'Green Tea','Beverage','cup',14.00,55,10,7),(39,'Chamomile Tea','Beverage','cup',12.00,50,10,7),(40,'Matcha Latte','Beverage','cup',28.00,40,10,7),(41,'Chai Latte','Beverage','cup',26.00,35,8,7),(42,'Iced Lemon Tea','Beverage','cup',18.00,45,10,7),(44,'Red Velvet Cookie','Pastry','piece',3.00,37,10,2);
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `suppliers`
--

DROP TABLE IF EXISTS `suppliers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `suppliers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `contact` varchar(120) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `suppliers`
--

LOCK TABLES `suppliers` WRITE;
/*!40000 ALTER TABLE `suppliers` DISABLE KEYS */;
INSERT INTO `suppliers` VALUES (1,'Jalisco Origin Coffee','John Perez','33-1247-8932'),(2,'Sweet Temptation Bakery','Mary Gonzalez','33-2891-4567'),(3,'Atemajac Valley Dairy','Charles Ramirez','33-3456-7821'),(4,'Sayula Tropical Fruits','Anne Martinez','33-4782-9103'),(5,'EcoPack Guadalajara','Robert Sanchez','33-5123-6789'),(6,'Sweeteners and Flavorings MX','Laura Torres','33-6891-2345'),(7,'Premium Tea & Infusions','James Morales','33-7234-5678');
/*!40000 ALTER TABLE `suppliers` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-26 22:23:43