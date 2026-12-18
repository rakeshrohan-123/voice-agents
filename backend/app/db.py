from typing import Optional, Union
import logging

from sqlalchemy import inspect, text
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from .core.config import settings
from .models.base import Base

logger = logging.getLogger(__name__)

engine: Optional[AsyncEngine] = None
AsyncSessionLocal: Optional[sessionmaker] = None


def _sync_missing_columns(connection) -> None:
    """Add columns introduced after a table was first created (dev-friendly migration)."""
    inspector = inspect(connection)
    tables = set(inspector.get_table_names())
    for table in Base.metadata.sorted_tables:
        if table.name not in tables:
            continue
        existing = {col["name"] for col in inspector.get_columns(table.name)}
        for column in table.columns:
            if column.name in existing:
                continue
            type_sql = column.type.compile(connection.dialect)
            connection.execute(text(f'ALTER TABLE "{table.name}" ADD COLUMN "{column.name}" {type_sql}'))
            logger.info("Added missing column %s.%s", table.name, column.name)


async def init_db() -> None:
    """Connect to Postgres, or fall back to SQLite for local development, then create tables."""
    global engine, AsyncSessionLocal
    if engine is not None:
        return

    url = settings.postgres_url
    candidate = create_async_engine(url, pool_pre_ping=True)
    try:
        async with candidate.connect() as conn:
            await conn.execute(text("SELECT 1"))
        logger.info("Connected to Postgres database")
    except Exception as exc:  # noqa: BLE001 - any connection failure should fall back
        await candidate.dispose()
        if not settings.DEV_SQLITE_FALLBACK:
            raise
        logger.warning(
            "Postgres unavailable (%s). Using local SQLite database at %s. Set DEV_SQLITE_FALLBACK=false to disable.",
            type(exc).__name__,
            settings.SQLITE_PATH,
        )
        candidate = create_async_engine(f"sqlite+aiosqlite:///{settings.SQLITE_PATH}")

    engine = candidate
    AsyncSessionLocal = sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)

    # Import every model module so Base.metadata is complete before create_all.
    from . import models  # noqa: F401

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.run_sync(_sync_missing_columns)
    logger.info("Database schema ready")


async def get_db() -> AsyncSession:
    if AsyncSessionLocal is None:
        await init_db()
    assert AsyncSessionLocal is not None
    async with AsyncSessionLocal() as session:
        yield session
