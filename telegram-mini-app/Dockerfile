FROM node:24-alpine

WORKDIR /app
COPY package.json ./
COPY server/ ./server/
COPY dist/ ./dist/
RUN mkdir -p /app/data && chown node:node /app/data

USER node
ENV HOST=0.0.0.0 PORT=5175 DATA_DIR=/app/data
EXPOSE 5175
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s \
  CMD node -e "fetch('http://127.0.0.1:5175/').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "server/index.mjs"]
