class NotFoundError(Exception):
    """Raised by services when a requested resource does not exist."""

    def __init__(self, message: str = "Not found") -> None:
        super().__init__(message)
        self.message = message
