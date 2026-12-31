FROM python:3.12-slim
WORKDIR /opt/mill
COPY desktop-requirements.txt .
RUN pip install --no-cache-dir -r desktop-requirements.txt && useradd -m mill
COPY --chown=mill:mill . .
USER mill
EXPOSE 8080
ENV CD_CONTAINER=1
CMD ["python","server.py"]
