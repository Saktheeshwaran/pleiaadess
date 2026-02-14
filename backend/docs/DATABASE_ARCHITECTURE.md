# Database Switching Architecture

## System Overview

```mermaid
graph TB
    A[.env File] -->|ENVIRONMENT Variable| B{Config.py}
    B -->|ENVIRONMENT=local| C[SQLite Database]
    B -->|ENVIRONMENT=production| D[PostgreSQL RDS]
    
    C -->|sqlite:///./pleidess.db| E[FastAPI Backend]
    D -->|postgresql://...| E
    
    F[update_env.py] -->|Updates| A
    G[switch_database.bat] -->|Calls| F
    H[Manual Edit] -->|Modifies| A
    
    style A fill:#e1f5ff
    style B fill:#fff4e1
    style C fill:#e8f5e9
    style D fill:#fce4ec
    style E fill:#f3e5f5
```

## Configuration Flow

```mermaid
sequenceDiagram
    participant User
    participant Script
    participant EnvFile as .env File
    participant Config as config.py
    participant Backend as FastAPI App
    participant DB as Database
    
    User->>Script: Run update_env.py --local
    Script->>EnvFile: Set ENVIRONMENT=local
    Script->>EnvFile: Set DATABASE_URL_LOCAL
    User->>Backend: Restart Server
    Backend->>Config: Load Settings
    Config->>EnvFile: Read ENVIRONMENT
    Config->>Config: Select DATABASE_URL
    Config->>DB: Connect to SQLite
    DB-->>Backend: Connection Established
```

## Switching Process

```mermaid
flowchart LR
    A[Start] --> B{Choose Method}
    B -->|Manual| C[Edit .env]
    B -->|Script| D[Run update_env.py]
    B -->|Batch| E[Run switch_database.bat]
    
    C --> F[Change ENVIRONMENT]
    D --> F
    E --> F
    
    F --> G[Restart Backend]
    G --> H{Environment?}
    
    H -->|local| I[Use SQLite]
    H -->|production| J[Use PostgreSQL]
    
    I --> K[Connected]
    J --> K
    
    style A fill:#4caf50
    style K fill:#4caf50
    style I fill:#2196f3
    style J fill:#ff9800
```

## File Structure

```
backend/
├── .env                          # Active configuration (gitignored)
├── .env.example                  # Template with all options
├── update_env.py                 # Python configuration tool
├── switch_database.bat           # Windows quick switcher
├── DATABASE_CONFIG.md            # Full documentation
├── DATABASE_SETUP_SUMMARY.md     # Quick reference
└── app/
    └── core/
        └── config.py             # Settings class with dynamic DB selection
```

## Environment Variables Hierarchy

```mermaid
graph TD
    A[ENVIRONMENT] -->|Controls| B[DATABASE_URL Property]
    
    B -->|If 'local'| C[DATABASE_URL_LOCAL]
    B -->|If 'production'| D[DATABASE_URL_PRODUCTION]
    
    C --> E[sqlite:///./pleidess.db]
    
    D --> F[DB_HOST]
    D --> G[DB_USER]
    D --> H[DB_PASSWORD]
    D --> I[DB_NAME]
    D --> J[DB_PORT]
    
    F --> K[postgresql://...]
    G --> K
    H --> K
    I --> K
    J --> K
    
    style A fill:#ff6b6b
    style B fill:#4ecdc4
    style E fill:#95e1d3
    style K fill:#f38181
```

## Quick Switch Commands

| Method | Command | Use Case |
|--------|---------|----------|
| **Python Interactive** | `python update_env.py` | Guided menu selection |
| **Python Direct** | `python update_env.py --local` | Quick local switch |
| **Python Direct** | `python update_env.py --production` | Quick production switch |
| **Windows Batch** | `switch_database.bat` | Windows users, GUI menu |
| **Manual** | Edit `.env` → `ENVIRONMENT=local` | Direct control |

## Database Comparison

| Feature | SQLite (Local) | PostgreSQL (RDS) |
|---------|----------------|------------------|
| **Setup** | None required | AWS RDS setup needed |
| **Cost** | Free | AWS charges apply |
| **Performance** | Fast for dev | Optimized for production |
| **Scalability** | Limited | Highly scalable |
| **Backup** | File copy | AWS automated backups |
| **Concurrent Users** | Limited | High concurrency |
| **Best For** | Development | Production |

## Security Considerations

```mermaid
mindmap
  root((Database Security))
    Environment Variables
      Never commit .env
      Use .gitignore
      Rotate credentials
    Local SQLite
      File permissions
      Backup regularly
      Development only
    PostgreSQL RDS
      Strong passwords
      Security groups
      SSL connections
      AWS Secrets Manager
    Best Practices
      Separate dev/prod
      Audit access logs
      Monitor connections
      Regular updates
```
