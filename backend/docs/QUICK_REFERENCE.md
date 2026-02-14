# 🚀 Quick Reference: Database Switching

## One-Line Summary
**Change `ENVIRONMENT=local` or `ENVIRONMENT=production` in `.env` file, then restart backend.**

---

## 🎯 Three Ways to Switch

### 1️⃣ Manual (Fastest)
```bash
# Open .env file and change:
ENVIRONMENT=local          # For SQLite
ENVIRONMENT=production     # For PostgreSQL
```

### 2️⃣ Python Script
```bash
python update_env.py --local        # Switch to SQLite
python update_env.py --production   # Switch to PostgreSQL
python update_env.py                # Interactive menu
```

### 3️⃣ Windows Batch File
```bash
switch_database.bat                 # GUI menu
```

---

## 📊 Database Options

| Setting | Database | Use Case |
|---------|----------|----------|
| `ENVIRONMENT=local` | **MySQL** | Development, Testing |
| `ENVIRONMENT=production` | **PostgreSQL RDS** | Production, AWS |

---

## ⚙️ MySQL Local Setup

For local development, update these in `.env`:

```env
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your-mysql-password
MYSQL_DATABASE=pleiadess
MYSQL_PORT=3306
```

## ⚙️ PostgreSQL RDS Setup

Before switching to production, update these in `.env`:

```env
DB_HOST=your-rds-endpoint.us-east-1.rds.amazonaws.com
DB_USER=postgres
DB_PASSWORD=your-secure-password
DB_NAME=pleiadess
```

---

## ✅ After Switching

**Always restart your backend server:**

```bash
# Stop current server (Ctrl+C)
# Then restart:
uvicorn app.main:app --reload
```

---

## 📁 Files Reference

| File | Purpose |
|------|---------|
| `.env` | Active configuration |
| `.env.example` | Template with all options |
| `update_env.py` | Configuration tool |
| `switch_database.bat` | Windows quick switcher |
| `DATABASE_CONFIG.md` | Full documentation |
| `DATABASE_SETUP_SUMMARY.md` | Complete guide |
| `DATABASE_ARCHITECTURE.md` | Visual diagrams |

---

## 🔍 Verify Current Database

Check your `.env` file:
```bash
# Look for this line:
ENVIRONMENT=local          # Currently using SQLite
ENVIRONMENT=production     # Currently using PostgreSQL
```

---

## 🆘 Troubleshooting

| Issue | Solution |
|-------|----------|
| Backend won't start | Check database credentials in `.env` |
| Can't connect to MySQL | Verify MySQL is installed and running |
| Can't connect to RDS | Verify security group allows your IP |
| Changes not applied | Restart backend server |
| MySQL database missing | Create database: `CREATE DATABASE pleiadess;` |

---

## 💡 Pro Tips

- ✅ Use **local** for development (requires MySQL installed)
- ✅ Use **production** only when deploying to AWS
- ✅ Never commit `.env` file (already in `.gitignore`)
- ✅ Keep database credentials secure
- ✅ Run migrations after switching: `alembic upgrade head`
- ✅ Install PyMySQL driver: `pip install pymysql`

---

## 🎓 How It Works

The `config.py` automatically selects the database:

```python
# Reads ENVIRONMENT from .env
if ENVIRONMENT == "production":
    use DATABASE_URL_PRODUCTION  # PostgreSQL
else:
    use DATABASE_URL_LOCAL       # MySQL
```

---

**That's it! Simple database switching with one environment variable.** 🎉
