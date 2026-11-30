from unittest.mock import MagicMock

from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.services.health_service import check_health


def test_check_health_reports_database_ok(db: Session):
    assert check_health(db).database == "ok"


def test_check_health_reports_database_unavailable():
    broken = MagicMock(spec=Session)
    broken.execute.side_effect = OperationalError("SELECT 1", {}, Exception("down"))
    assert check_health(broken).database == "unavailable"
