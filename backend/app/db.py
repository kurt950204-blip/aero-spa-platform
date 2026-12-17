@contextmanager
def get_db_connection():
    clean_url = DATABASE_URL.replace("&channel_binding=require", "").replace("?channel_binding=require&", "?").replace("?channel_binding=require", "")
    conn = psycopg.connect(clean_url, row_factory=dict_row)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_database():
    if not USE_POSTGRES:
        return

    schema_path = ROOT_DIR / "database" / "schema.sql"
    seed_path = ROOT_DIR / "database" / "seed.sql"
    if not schema_path.exists() or not seed_path.exists():
        return

    schema_sql = schema_path.read_text(encoding="utf-8")
    seed_sql = seed_path.read_text(encoding="utf-8")
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(schema_sql)
            cur.execute(seed_sql)
