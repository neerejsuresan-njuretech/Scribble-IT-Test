# syntax=docker/dockerfile:1.7
FROM python:3.11-slim AS builder

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /build

# Every dependency ships prebuilt wheels for linux/amd64 and linux/arm64 (psycopg[binary]
# bundles libpq), so no compiler or apt packages are needed. Keeps small ARM hosts fast.
COPY requirements.txt .
RUN python -m venv /opt/venv \
    && /opt/venv/bin/pip install --only-binary=:all: -r requirements.txt

FROM python:3.11-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH"

RUN groupadd --gid 10001 scribble \
    && useradd --uid 10001 --gid scribble --shell /usr/sbin/nologin --create-home scribble \
    && mkdir -p /var/lib/scribble-it/uploads \
    && chown -R scribble:scribble /var/lib/scribble-it

WORKDIR /app

COPY --from=builder /opt/venv /opt/venv
COPY alembic.ini ./
COPY pyproject.toml ./
COPY alembic ./alembic
COPY app ./app
COPY tests ./tests

RUN chown -R scribble:scribble /app

USER scribble

EXPOSE 8000

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=4)"]

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
