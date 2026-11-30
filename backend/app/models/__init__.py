"""ORM models (the M in MVC).

Import every model module here so Alembic autogenerate sees all tables via Base.metadata.
"""

from app.models.base import Base
from app.models.contact import Contact

__all__ = ["Base", "Contact"]
