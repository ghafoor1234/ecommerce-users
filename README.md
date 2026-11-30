# E-commerce Users API

## Run tests locally
1. Start PostgreSQL and create a DB:
   `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=ecommerce_test postgres:16`
2. `npm install`
3. `npm test`

Set `DATABASE_URL` to use a different database.