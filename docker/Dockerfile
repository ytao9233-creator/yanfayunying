FROM harbocto.boe.com.cn/public/node:20 AS compile
WORKDIR /app
COPY . .
RUN npm install -g pnpm@10.19.0
RUN pnpm install --registry http://npmcto.boe.com.cn:4873 && pnpm run build:test

FROM harbocto.boe.com.cn/public/nginx:1.27.0
EXPOSE 80
COPY --from=compile /app/apps/playground/dist /usr/share/nginx/html
RUN mkdir -p /var/run/nginx \
    && mkdir -p /var/cache/nginx/client_temp \
    && mkdir -p /var/cache/nginx/proxy_temp \
    && chown -R nginx:nginx /var/run/nginx \
    && chown -R nginx:nginx /var/cache/nginx
RUN chmod -R 755 /usr/share/nginx/html
