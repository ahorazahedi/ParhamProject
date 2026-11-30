from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, text

from app.core.config import settings

BACKEND = Path(__file__).resolve().parents[2]


@pytest.fixture
def alembic_cfg(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> tuple[Config, str]:
    url = f"sqlite:///{tmp_path / 'migrate.db'}"
    # migrations/env.py reads settings.database_url at run time
    monkeypatch.setattr(settings, "database_url", url)
    cfg = Config(str(BACKEND / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND / "migrations"))
    return cfg, url


def test_upgrade_creates_contacts_table(alembic_cfg):
    cfg, url = alembic_cfg
    command.upgrade(cfg, "head")
    engine = create_engine(url)
    insp = inspect(engine)
    assert "contacts" in insp.get_table_names()
    columns = {c["name"]: c for c in insp.get_columns("contacts")}
    assert set(columns) == {"id", "first_name", "phone_number", "created_at", "updated_at"}
    assert not columns["first_name"]["nullable"]
    assert not columns["phone_number"]["nullable"]
    index_columns = [i["column_names"] for i in insp.get_indexes("contacts")]
    assert ["phone_number"] in index_columns
    engine.dispose()


def test_upgraded_schema_applies_server_defaults(alembic_cfg):
    cfg, url = alembic_cfg
    command.upgrade(cfg, "head")
    engine = create_engine(url)
    with engine.begin() as conn:
        conn.execute(
            text("INSERT INTO contacts (first_name, phone_number) VALUES ('A', '1234567')")
        )
        row = conn.execute(text("SELECT created_at, updated_at FROM contacts")).one()
    assert row.created_at is not None
    assert row.updated_at is not None
    engine.dispose()


def test_downgrade_drops_contacts_table(alembic_cfg):
    cfg, url = alembic_cfg
    command.upgrade(cfg, "head")
    command.downgrade(cfg, "base")
    engine = create_engine(url)
    assert "contacts" not in inspect(engine).get_table_names()
    engine.dispose()


def test_upgrade_is_repeatable_after_downgrade(alembic_cfg):
    cfg, url = alembic_cfg
    command.upgrade(cfg, "head")
    command.downgrade(cfg, "base")
    command.upgrade(cfg, "head")
    engine = create_engine(url)
    assert "contacts" in inspect(engine).get_table_names()
    engine.dispose()


def test_models_match_migrated_schema(alembic_cfg):
    from alembic.autogenerate import compare_metadata
    from alembic.migration import MigrationContext

    from app.models import Base

    cfg, url = alembic_cfg
    command.upgrade(cfg, "head")
    engine = create_engine(url)
    with engine.connect() as conn:
        diff = compare_metadata(MigrationContext.configure(conn), Base.metadata)
    engine.dispose()
    assert diff == []
