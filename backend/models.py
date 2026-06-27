from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy.sql import func

from database import Base


class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True, autoincrement=True)
    symptoms = Column(Text, nullable=False)
    severity = Column(String(20), nullable=False)
    action = Column(String(50), nullable=False)
    red_flags = Column(Text, nullable=False)   # JSON-encoded array
    explanation = Column(Text, nullable=False)
    context = Column(Text, nullable=True)      # JSON-encoded [{question, answer}] from clarify step
    language = Column(String(5), default="en")
    synced = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
