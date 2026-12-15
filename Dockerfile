FROM node:20-bookworm-slim
RUN apt-get update && apt-get install -y python3 python3-venv && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY engine/requirements.txt engine/
RUN python3 -m venv /venv && /venv/bin/pip install --no-cache-dir -r engine/requirements.txt
COPY package.json ./
RUN npm install --omit=dependencies
COPY . .
ENV PATH="/venv/bin:$PATH"
CMD ["sh","start.sh"]
