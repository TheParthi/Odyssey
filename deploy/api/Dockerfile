# The API, exactly as it was tested: `scripts/make-api-bundle.mjs` puts the compiled code and
# the very node_modules the tests ran against into ./app, so nothing is downloaded or built here.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY app/ ./
USER node
EXPOSE 8080
CMD ["node", "dist/server.js"]
