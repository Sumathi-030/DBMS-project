
# StitchCraft AI – Database

## Database Information
- Database: PostgreSQL
- Hosting: Supabase
- Schema: public

## Files

### schema.sql
Contains the SQL definitions for all seven database tables, constraints, relationships and indexes.

### seed.sql
Contains illustrative sample data for yarn types and crochet tutorials.

### queries.sql
Contains reusable SQL queries for:
- Retrieving user projects
- Fetching patterns and rounds
- Retrieving saved tutorials
- Filtering tutorials by difficulty
- Calculating yarn requirements and estimated costs
- Counting saved tutorials

## Database Tables
1. users
2. projects
3. patterns
4. pattern_rounds
5. yarn_types
6. tutorials
7. saved_tutorials

## Notes
- UUIDs are used as primary keys.
- Foreign keys maintain referential integrity.
- JSONB stores structured crochet pattern data.
- Sample yarn prices are illustrative and should be verified before real-world use.
- Database credentials must be stored securely in backend environment variables.
- Alembic migrations should be coordinated with the backend team.
