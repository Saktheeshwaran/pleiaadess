# Database Configuration Guide

This guide explains how to switch between local SQLite and remote PostgreSQL RDS databases.

## Quick Start

### Switch to Local Database (SQLite)
1. Open `.env` file
2. Set: `ENVIRONMENT=local`
3. Restart the backend server

### Switch to Remote Database (PostgreSQL RDS)
1. Open `.env` file
2. Set: `ENVIRONMENT=production`
3. Update RDS credentials:
   ```env
   DB_HOST=your-rds-endpoint.region.rds.amazonaws.com
   DB_USER=postgres
   DB_PASSWORD=your-password
   DB_NAME=pleiadess
   ```
4. Restart the backend server

## Configuration Details

### Environment Variable: `ENVIRONMENT`
- **`local`**: Uses SQLite database (file-based, no setup required)
- **`production`**: Uses PostgreSQL RDS (requires AWS RDS setup)

### Database URLs
The application automatically selects the correct database URL based on the `ENVIRONMENT` variable:

- **Local**: `DATABASE_URL_LOCAL=sqlite:///./pleidess.db`
- **Production**: `DATABASE_URL_PRODUCTION=postgresql://user:password@host:5432/dbname`

## Setup Instructions

### First Time Setup
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. For local development (default):
   - No changes needed, `ENVIRONMENT=local` is already set
   - SQLite database will be created automatically

3. For AWS RDS PostgreSQL:
   - Update `ENVIRONMENT=production`
   - Fill in your RDS credentials in the `.env` file

### Using the Update Script
Run the `update_env.py` script to automatically configure your `.env` file:

```bash
python update_env.py
```

This script will:
- Preserve existing credentials
- Set up the database configuration
- Display current settings

## How It Works

The `config.py` file contains a dynamic property that automatically selects the database:

```python
@property
def DATABASE_URL(self) -> str:
    if self.ENVIRONMENT.lower() in ["production", "aws", "prod"]:
        return self.DATABASE_URL_PRODUCTION or self.DATABASE_URL_LOCAL
    return self.DATABASE_URL_LOCAL
```

## Troubleshooting

### Database Connection Issues
1. **Local SQLite**: Ensure the backend has write permissions in the directory
2. **Remote PostgreSQL**: 
   - Verify RDS endpoint is correct
   - Check security group allows inbound connections
   - Confirm database credentials are correct
   - Test connection: `psql -h <DB_HOST> -U <DB_USER> -d <DB_NAME>`

### Switching Databases
- Always restart the backend server after changing `ENVIRONMENT`
- Run migrations if needed: `alembic upgrade head`

## Examples

### Example 1: Local Development
```env
ENVIRONMENT=local
DATABASE_URL_LOCAL=sqlite:///./pleidess.db
```

### Example 2: AWS Production
```env
ENVIRONMENT=production
DB_HOST=pleiadess-db.c8xo2o88a9ic.us-east-1.rds.amazonaws.com
DB_USER=postgres
DB_PASSWORD=YOUR_SECURE_PASSWORD
DB_NAME=pleiadess
DB_PORT=5432
DATABASE_URL_PRODUCTION=postgresql://postgres:YOUR_SECURE_PASSWORD@pleiadess-db.c8xo2o88a9ic.us-east-1.rds.amazonaws.com:5432/pleiadess
```

## Security Notes

- Never commit `.env` file to version control (already in `.gitignore`)
- Use strong passwords for production databases
- Rotate credentials regularly
- Use AWS Secrets Manager for production credentials (recommended)
