# StitchCraft AI – Database Design

## 1. Database Overview
Database: PostgreSQL
Hosting: Supabase
Schema: public

## 2. Tables
1. users – Stores user account information.
2. projects – Stores crochet projects created by users.
3. patterns – Stores AI-generated crochet patterns.
4. pattern_rounds – Stores individual rounds and stitch counts.
5. yarn_types – Stores yarn details and pricing.
6. tutorials – Stores crochet tutorial information.
7. saved_tutorials – Stores tutorials saved by users.

## 3. Relationships
- One user can create many projects.
- One project can contain many patterns.
- One pattern can contain many pattern rounds.
- One user can save many tutorials.
- One tutorial can be saved by many users.

## 4. Database Design Decisions
- UUID is used for primary keys.
- Foreign keys maintain relationships between tables.
- CASCADE deletion maintains referential integrity.
- JSONB stores structured AI-generated pattern data.
- A composite primary key prevents duplicate saved tutorials.
- Indexes improve query performance.

## 5. Yarn Data
Sample yarn records are currently inserted for testing.
Prices and quantities are illustrative sample values.

## 6. Testing
- Table creation verified.
- Foreign key relationships verified.
- Indexes verified.
- Tutorial saving and retrieval tested.
- Yarn cost estimation query tested.
## 7. Constraint and Cascade Testing

- Verified negative yarn prices are rejected.
- Verified zero yards per skein are rejected.
- Verified invalid pattern versions are rejected.
- Verified invalid pattern statuses are rejected (subject to existing project availability).
- Verified negative stitch counts are rejected.
- Verified zero round numbers are rejected.
- Verified duplicate saved tutorials are prevented.
- Verified projects cannot reference nonexistent users.
- Verified ON DELETE CASCADE removes saved tutorial relationships.
- Confirmed tutorial records remain intact after user deletion.
## 8. Constraint and Cascade Testing Results

### CHECK Constraints
- Negative stitch count rejected.
- Zero round number rejected.
- Invalid pattern status rejected.
- Zero pattern version rejected.
- Negative yarn price rejected.
- Zero yards per skein rejected.

### UNIQUE Constraints
- Duplicate pattern version rejected.
- Duplicate round number rejected.
- Duplicate saved tutorial rejected.

### FOREIGN KEY Constraints
- Project insertion with a nonexistent user ID rejected.

### CASCADE Testing
- Deleting a user removed associated saved tutorial records.
- Deleting a project removed its associated pattern.
- Deleting a pattern removed its associated rounds.
- Verified all three records were deleted successfully.