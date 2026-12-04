FROM python:3.12-slim

WORKDIR /app

RUN useradd --create-home --uid 10001 decoy

COPY sandbox/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY sandbox/decoy_service.py /app/decoy_service.py
COPY sandbox/persona/ /app/persona/
COPY data/nextel_source_of_truth.md /app/data/nextel_source_of_truth.md

USER decoy
EXPOSE 9100
CMD ["uvicorn", "decoy_service:app", "--host", "0.0.0.0", "--port", "9100"]
