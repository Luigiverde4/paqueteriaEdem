.PHONY: install format format-check up down logs dev db-migrate db-generate db-studio db-seed db-reset

install: ## Instala las dependencias (incluida la versión fija de Prettier)
	npm ci
	npm ci --prefix server

format: ## Formatea todo el repo con Prettier
	npm run format

format-check: ## Comprueba el formato sin modificar nada (lo mismo que hace el CI)
	npm run format:check

up: ## Levanta los contenedores (Postgres, API...)
	docker compose up -d --build

down: ## Para y elimina los contenedores
	docker compose down

logs: ## Sigue los logs de los contenedores
	docker compose logs -f

dev: ## Arranca el servidor en modo desarrollo
	npm --prefix server run dev

db-migrate: ## Aplica las migraciones de Prisma
	npm --prefix server run db:migrate

db-seed: ## Semilla la base de datos con datos de prueba
	npm --prefix server run db:seed

db-reset: ## Borra todos los datos de la BBDD local, reaplica las migraciones y carga el seed
	npm --prefix server run db:reset
	npm --prefix server run db:seed

db-generate: ## Genera el cliente de Prisma a partir del esquema
	npm --prefix server run db:generate

db-studio: ## Abre Prisma Studio
	npm --prefix server run db:studio
