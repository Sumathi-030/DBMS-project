
-- StitchCraft AI - Sample Data
-- Illustrative test data only

INSERT INTO yarn_types
(yarn_name, yarn_weight, yards_per_skein, price_per_skein)
VALUES
('Cotton Yarn', 'DK', 200, 150),
('Acrylic Yarn', 'Worsted', 250, 180),
('Wool Yarn', 'Bulky', 150, 220),
('Cotton Blend', 'Sport', 300, 200),
('Chenille Yarn', 'Super Bulky', 100, 250);

INSERT INTO tutorials
(title, description, difficulty, category)
VALUES
('Crochet Basics for Beginners',
 'Learn the basic tools and techniques of crochet.',
 'Beginner', 'Basics'),

('How to Make a Magic Ring',
 'Learn how to create an adjustable magic ring.',
 'Beginner', 'Techniques'),

('Single Crochet Stitch',
 'Learn the single crochet stitch step by step.',
 'Beginner', 'Stitches'),

('Crochet Increases and Decreases',
 'Learn how to shape crochet projects.',
 'Intermediate', 'Techniques'),

('Amigurumi Teddy Bear',
 'Learn the basics of making a crochet teddy bear.',
 'Intermediate', 'Amigurumi');
