# Database Switching - MySQL Edition

## ✅ Configuration Updated

Your backend has been successfully configured to use **MySQL for local development** and **PostgreSQL for production (AWS RDS)**.

## 🔄 What Changed

### Previous Setup
- **Local**: SQLite (file-based database)
- **Production**: PostgreSQL RDS

### New Setup
- **Local**: MySQL (requires MySQL server)
- **Production**: PostgreSQL RDS (unchanged)

## 🚀 Quick Start

### 1. Install MySQL
See [`MYSQL_SETUP.md`](MYSQL_SETUP.md) for detailed installation instructions.

**Quick install:**
- **Windows**: Download from https://dev.mysql.com/downloads/installer/
- **macOS**: `brew install mysql && brew services start mysql`
- **Linux**: `sudo apt install mysql-server`

### 2. Create Database
```bash
mysql -u root -p
CREATE DATABASE pleiadess;
EXIT;
```

### 3. Install PyMySQL Driver
```bash
pip install pymysql
```

### 4. Configure .env
Update your `.env` file with MySQL credentials:

```env
ENVIRONMENT=local

# MySQL Configuration
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your-mysql-password
MYSQL_DATABASE=pleiadess
MYSQL_PORT=3306
```

### 5. Run Migrations
```bash
alembic upgrade head
```

### 6. Start Backend
```bash
uvicorn app.main:app --reload
```

## 📊 Database Switching

| Environment Setting | Database Used | Use Case |
|-------------------|---------------|----------|
| `ENVIRONMENT=local` | **MySQL** (localhost) | Development |
| `ENVIRONMENT=production` | **PostgreSQL RDS** (AWS) | Production |

## 🔧 Configuration Files Updated

1. **`app/core/config.py`**
   - Changed `DATABASE_URL_LOCAL` to use MySQL
   - Added MySQL connection parameters
   - Updated dynamic URL construction

2. **`.env.example`**
   - Replaced SQLite config with MySQL
   - Added MySQL credentials template

3. **`update_env.py`**
   - Updated to generate MySQL configuration
   - Modified display messages

4. **Documentation**
   - `QUICK_REFERENCE.md` - Updated
   - `MYSQL_SETUP.md` - New comprehensive guide

## 📝 .env File Structure

```env
# Environment Switch
ENVIRONMENT=local              # or 'production'

# LOCAL: MySQL Configuration
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your-password
MYSQL_DATABASE=pleiadess
MYSQL_PORT=3306

# PRODUCTION: PostgreSQL RDS Configuration
DB_HOST=your-rds-endpoint.region.rds.amazonaws.com
DB_USER=postgres
DB_PASSWORD=your-rds-password
DB_NAME=pleiadess
DB_PORT=5432
```

## 🎯 How It Works

The `config.py` dynamically constructs the MySQL connection string:

```python
def _get_local_database_url(self) -> str:
    if self.DATABASE_URL_LOCAL:
        return self.DATABASE_URL_LOCAL
    # Auto-construct from components
    return f"mysql+pymysql://{self.MYSQL_USER}:{self.MYSQL_PASSWORD}@{self.MYSQL_HOST}:{self.MYSQL_PORT}/{self.MYSQL_DATABASE}"
```

## ⚠️ Important Notes

### Before You Start
- ✅ MySQL must be installed and running
- ✅ Database `pleiadess` must be created
- ✅ PyMySQL driver must be installed
- ✅ Credentials in `.env` must be correct

### After Switching
- ✅ Always restart the backend server
- ✅ Run migrations if needed
- ✅ Verify connection

## 🆘 Troubleshooting

| Issue | Solution |
|-------|----------|
| "Can't connect to MySQL server" | Start MySQL service |
| "Access denied" | Check username/password in `.env` |
| "Unknown database" | Create database: `CREATE DATABASE pleiadess;` |
| "No module named pymysql" | Install: `pip install pymysql` |
| Backend won't start | Check all MySQL credentials |

### Check MySQL Status

**Windows:**
```bash
# Check in Services app or:
net start MySQL80
```

**macOS:**
```bash
brew services list
# or
brew services start mysql
```

**Linux:**
```bash
sudo systemctl status mysql
# or
sudo systemctl start mysql
```

## 📚 Documentation

- **[MYSQL_SETUP.md](MYSQL_SETUP.md)** - Complete MySQL installation guide
- **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** - Quick command reference
- **[DATABASE_CONFIG.md](DATABASE_CONFIG.md)** - Full configuration guide
- **[DATABASE_ARCHITECTURE.md](DATABASE_ARCHITECTURE.md)** - System architecture

## 🔐 Security Tips

1. Use strong MySQL passwords
2. Create dedicated database user (not root)
3. Never commit `.env` to version control
4. Keep credentials secure
5. Regular database backups

## ✨ Benefits of MySQL

- ✅ More production-like than SQLite
- ✅ Better performance for complex queries
- ✅ Supports concurrent connections
- ✅ Industry-standard RDBMS
- ✅ Easy migration to production PostgreSQL

## 🎉 You're Ready!

Your backend now uses MySQL for local development. Follow the Quick Start steps above to get started!
