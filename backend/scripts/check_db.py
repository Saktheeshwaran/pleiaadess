import sqlite3
import os

def check_tables(db_path):
    if not os.path.exists(db_path):
        print(f"File {db_path} does not exist.")
        return
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
    tables = cursor.fetchall()
    print(f"Tables in {db_path}: {tables}")
    conn.close()

if __name__ == "__main__":
    check_tables("sql_app.db")
    check_tables("miai.db")
