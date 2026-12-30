FROM python:3.14.5-slim

WORKDIR /app
COPY baseline/requirements.txt baseline/requirements.txt
RUN python -m pip install --no-cache-dir -r baseline/requirements.txt

COPY data/words_alpha.txt data/words_alpha.txt
COPY baseline/main.py baseline/main.py

EXPOSE 8000
CMD ["python", "-m", "uvicorn", "baseline.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--no-access-log"]
