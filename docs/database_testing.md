# StitchCraft AI – Database Testing

## 1. Table Verification
All seven database tables were created successfully:
- users
- projects
- patterns
- pattern_rounds
- yarn_types
- tutorials
- saved_tutorials

## 2. Relationship Verification
Verified five foreign key relationships:
- projects.user_id → users.id
- patterns.project_id → projects.id
- pattern_rounds.pattern_id → patterns.id
- saved_tutorials.user_id → users.id
- saved_tutorials.tutorial_id → tutorials.id

## 3. Index Verification
Verified primary key, unique constraint and manually created indexes.

## 4. Tutorial Testing
- Inserted sample tutorial records.
- Tested saving tutorials for a user.
- Verified saved tutorials using JOIN queries.
- Confirmed the test user had two saved tutorials.

## 5. Yarn Estimation Testing
Tested the yarn cost query using:
- Yarn: Cotton Yarn
- Required quantity: 300 yards
- Available quantity per skein: 200 yards
- Price per skein: ₹150

Expected result:
- Skeins required: 2
- Estimated cost: ₹300

## 6. Test Status
All the above database operations were successfully verified.
## 7. Constraint and Cascade Testing

### CHECK Constraints
- Negative stitch counts were rejected.
- Zero round numbers were rejected.
- Invalid pattern validation statuses were rejected.
- Zero pattern versions were rejected.
- Negative yarn prices were rejected.
- Zero yards per skein were rejected.

### UNIQUE Constraints
- Duplicate pattern versions were rejected.
- Duplicate pattern rounds were rejected.
- Duplicate saved tutorials were prevented.

### FOREIGN KEY Constraints
- Inserting a project with a nonexistent user ID was rejected.

### CASCADE Testing
- Deleting a user removed associated saved tutorial relationships.
- Deleting a project cascaded to its associated patterns and pattern rounds.
- Verified that the related records were deleted successfully.
- Confirmed that tutorial records remained intact after user deletion.