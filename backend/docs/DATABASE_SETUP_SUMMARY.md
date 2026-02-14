# Database Switching Setup - Summary

## ✅ What Was Done

I've successfully configured your backend to easily switch between **local SQLite** and **remote PostgreSQL RDS** databases with a simple environment variable change.

## 📁 Files Created/Modified

### 1. **`.env.example`** - Template Configuration File
   - Comprehensive template with all environment variables
   - Clear instructions on how to switch databases
   - Includes all optional configurations (payment gateways, OAuth, email, etc.)

### 2. **`DATABASE_CONFIG.md`** - Complete Documentation
   - Step-by-step guide for switching databases
   - Troubleshooting tips
   - Security best practices
   - Example configurations

### 3. **`update_env.py`** - Enhanced Configuration Tool
   - Interactive menu for database selection
   - Command-line arguments support (`--local` or `--production`)
   - Preserves existing credentials
   - Beautiful formatted output with status messages

### 4. **`switch_database.bat`** - Quick Switcher (Windows)
   - One-click database switching
   - User-friendly menu interface
   - Automatic script execution

## 🚀 How to Use

### Method 1: Manual Switch (Simplest)
1. Open `.env` file
2. Change the `ENVIRONMENT` variable:
   - For **local SQLite**: `ENVIRONMENT=local`
   - For **remote PostgreSQL**: `ENVIRONMENT=production`
3. Restart your backend server

### Method 2: Using Python Script
```bash
# Interactive mode
python update_env.py

# Direct commands
python update_env.py --local        # Switch to SQLite
python update_env.py --production   # Switch to PostgreSQL
```

### Method 3: Using Batch Script (Windows Only)
```bash
# Run the batch file
switch_database.bat

# Then select your option from the menu
```

## 🔧 How It Works

The configuration uses a **dynamic property** in `config.py`:

```python
@property
def DATABASE_URL(self) -> str:
    if self.ENVIRONMENT.lower() in ["production", "aws", "prod"]:
        return self.DATABASE_URL_PRODUCTION or self.DATABASE_URL_LOCAL
    return self.DATABASE_URL_LOCAL
```

This automatically selects the correct database based on the `ENVIRONMENT` variable.

## 📊 Database Configurations

### Local SQLite (Development)
```env
ENVIRONMENT=local
DATABASE_URL_LOCAL=sqlite:///./pleidess.db
```
- ✅ No setup required
- ✅ Perfect for development
- ✅ File-based, portable
- ✅ No external dependencies

### Remote PostgreSQL RDS (Production)
```env
ENVIRONMENT=production
DB_HOST=your-rds-endpoint.region.rds.amazonaws.com
DB_USER=postgres
DB_PASSWORD=your-password
DB_NAME=pleiadess
DB_PORT=5432
DATABASE_URL_PRODUCTION=postgresql://user:password@host:5432/dbname
```
- ✅ Production-ready
- ✅ Scalable
- ✅ AWS managed
- ⚠️ Requires RDS setup

## 🎯 Quick Reference

| Action | Command |
|--------|---------|
| Switch to Local | `python update_env.py --local` |
| Switch to Production | `python update_env.py --production` |
| Interactive Menu | `python update_env.py` |
| Windows Quick Switch | `switch_database.bat` |
| Manual Edit | Edit `ENVIRONMENT` in `.env` |

## ⚠️ Important Notes

1. **Always restart the backend** after changing the database environment
2. **Never commit `.env`** to version control (already in `.gitignore`)
3. **Update RDS credentials** in `.env` before switching to production
4. **Run migrations** if needed after switching: `alembic upgrade head`

## 🔐 Security Best Practices

- Use strong passwords for production databases
- Rotate credentials regularly
- Consider using AWS Secrets Manager for production
- Keep `.env` file secure and never share it

## 📚 Additional Resources

- **Full Documentation**: See `DATABASE_CONFIG.md`
- **Environment Template**: See `.env.example`
- **Configuration Code**: See `app/core/config.py`

## 🎉 You're All Set!

Your backend now has a simple, reliable way to switch between local and remote databases. Just change one variable and restart!
