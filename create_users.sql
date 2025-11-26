CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  address VARCHAR(255),
  contact VARCHAR(50),
  role ENUM('admin','user') DEFAULT 'user'
);

INSERT INTO users (username, email, password, address, contact, role)
VALUES ('Admin','admin@example.com', SHA1('admin123'), 'N/A', '0000000000', 'admin')
ON DUPLICATE KEY UPDATE username = VALUES(username);