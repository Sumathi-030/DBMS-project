
-- StitchCraft AI - Reusable Database Queries

-- 1. Get all projects belonging to a user
SELECT *
FROM projects
WHERE user_id = :user_id
ORDER BY created_at DESC;

-- 2. Get all patterns belonging to a project
SELECT *
FROM patterns
WHERE project_id = :project_id
ORDER BY version DESC;

-- 3. Get all rounds of a pattern
SELECT *
FROM pattern_rounds
WHERE pattern_id = :pattern_id
ORDER BY round_number;

-- 4. Get tutorials saved by a user
SELECT t.*
FROM tutorials t
JOIN saved_tutorials st
    ON t.id = st.tutorial_id
WHERE st.user_id = :user_id
ORDER BY st.saved_at DESC;

-- 5. Get tutorials by difficulty
SELECT *
FROM tutorials
WHERE difficulty = :difficulty;

-- 6. Calculate yarn skeins and estimated cost
SELECT
    yarn_name,
    CEIL(:required_yards / yards_per_skein) AS skeins_required,
    CEIL(:required_yards / yards_per_skein)
        * price_per_skein AS estimated_cost
FROM yarn_types
WHERE id = :yarn_id;

-- 7. Count saved tutorials for each user
SELECT
    u.username,
    COUNT(st.tutorial_id) AS saved_tutorial_count
FROM users u
LEFT JOIN saved_tutorials st
    ON u.id = st.user_id
GROUP BY u.id, u.username;
-- 8. Save a tutorial for a user
INSERT INTO saved_tutorials (user_id, tutorial_id)
VALUES (:user_id, :tutorial_id)
ON CONFLICT (user_id, tutorial_id) DO NOTHING;

-- 9. Remove a saved tutorial
DELETE FROM saved_tutorials
WHERE user_id = :user_id
AND tutorial_id = :tutorial_id;