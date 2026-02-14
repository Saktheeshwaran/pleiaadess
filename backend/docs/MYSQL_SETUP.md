# MySQL Setup Guide for Local Development

## Prerequisites

Before using MySQL as your local database, you need to have MySQL installed and running on your system.

## Installation

### Windows
1. **Download MySQL Installer**
   - Visit: https://dev.mysql.com/downloads/installer/
   - Download MySQL Installer for Windows
   - Choose "mysql-installer-community"

2. **Install MySQL**
   - Run the installer
   - Choose "Developer Default" or "Server only"
   - Set a root password (remember this!)
   - Complete the installation

3. **Verify Installation**
   ```bash
   mysql --version
   ```

### macOS
```bash
# Using Homebrew
brew install mysql

# Start MySQL service
brew services start mysql

# Secure installation
mysql_secure_installation
```

### Linux (Ubuntu/Debian)
```bash
# Install MySQL
sudo apt update
sudo apt install mysql-server

# Start MySQL service
sudo systemctl start mysql
sudo systemctl enable mysql

# Secure installation
sudo mysql_secure_installation
```

## Database Setup

### 1. Create Database

```bash
# Login to MySQL
mysql -u root -p

# Create database
CREATE DATABASE pleiadess;

# Verify
SHOW DATABASES;

# Exit
EXIT;
```

### 2. Create User (Optional but Recommended)

```sql
-- Create a dedicated user for the application
CREATE USER 'pleiadess_user'@'localhost' IDENTIFIED BY 'your_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON pleiadess.* TO 'pleiadess_user'@'localhost';

-- Apply changes
FLUSH PRIVILEGES;
```

## Configure .env File

Update your `.env` file with MySQL credentials:

```env
# Using root user
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=root1234
MYSQL_DATABASE=pleiadess
MYSQL_PORT=3306
```

Or if you created a dedicated user:

```env
# Using dedicated user
MYSQL_HOST=localhost
MYSQL_USER=pleiadess_user
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=pleiadess
MYSQL_PORT=3306
```

## Install Python MySQL Driver

The application uses PyMySQL as the MySQL driver. Install it:

```bash
pip install pymysql
```

Or if you have a requirements.txt:

```bash
pip install -r requirements.txt
```

## Run Database Migrations

After setting up MySQL, run the migrations to create tables:

```bash
# Navigate to backend directory
cd backend

# Run migrations
alembic upgrade head
```

## Verify Connection

Test your MySQL connection:

```python
# test_connection.py
from app.core.config import settings

print(f"Database URL: {settings.DATABASE_URL}")
print(f"Environment: {settings.ENVIRONMENT}")
```

Run it:
```bash
python test_connection.py
```

## Common Issues

### Issue: "Can't connect to MySQL server"
**Solution:**
- Verify MySQL service is running
- Windows: Check Services app
- macOS/Linux: `sudo systemctl status mysql`

### Issue: "Access denied for user"
**Solution:**
- Check username and password in `.env`
- Reset MySQL root password if forgotten

### Issue: "Unknown database 'pleiadess'"
**Solution:**
- Create the database: `CREATE DATABASE pleiadess;`

### Issue: "No module named 'pymysql'"
**Solution:**
- Install PyMySQL: `pip install pymysql`

## MySQL Commands Reference

```bash
# Start MySQL service
# Windows: Services app or
net start MySQL80

# macOS
brew services start mysql

# Linux
sudo systemctl start mysql

# Stop MySQL service
# Windows
net stop MySQL80

# macOS
brew services stop mysql

# Linux
sudo systemctl stop mysql

# Check MySQL status
# macOS
brew services list

# Linux
sudo systemctl status mysql
```

## Security Best Practices

1. **Use Strong Passwords**
   - Minimum 12 characters
   - Mix of letters, numbers, symbols

2. **Create Dedicated User**
   - Don't use root for application
   - Grant only necessary privileges

3. **Secure .env File**
   - Never commit to version control
   - Set proper file permissions

4. **Regular Backups**
   ```bash
   mysqldump -u root -p pleiadess > backup.sql
   ```

5. **Keep MySQL Updated**
   - Regularly update to latest stable version

## Next Steps

After MySQL is set up:
1. ✅ Verify MySQL is running
2. ✅ Database `pleiadess` is created
3. ✅ `.env` file is configured
4. ✅ PyMySQL is installed
5. ✅ Run migrations: `alembic upgrade head`
6. ✅ Start backend: `uvicorn app.main:app --reload`

Your local MySQL database is now ready! 🎉
