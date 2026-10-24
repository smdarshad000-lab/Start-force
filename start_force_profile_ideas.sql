\set ON_ERROR_STOP on

BEGIN;

DO $$
BEGIN
  IF current_database() <> 'start_force' THEN
    RAISE EXCEPTION 'Wrong database';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM users
    WHERE id = 'b38df59e-b438-458e-ae71-8efcab48b682'
      AND name = 'Arshad Test'
  ) THEN
    RAISE EXCEPTION 'Expected account not found';
  END IF;
END
$$;

CREATE TEMP TABLE seed_concepts (
  number integer PRIMARY KEY,
  title text NOT NULL,
  category text NOT NULL,
  concept text NOT NULL
) ON COMMIT DROP;

INSERT INTO seed_concepts VALUES
(1, 'AgriVision AI', 'Agritech', 'AI-assisted crop disease identification'),
(2, 'MediReach', 'Healthcare', 'Remote healthcare coordination'),
(3, 'EduPath', 'Education', 'Personalized learning pathways'),
(4, 'AquaSense', 'Climate Tech', 'Water quality monitoring'),
(5, 'EcoLoop', 'Climate Tech', 'Recycling and circular resource exchange'),
(6, 'VentureMatch', 'Technology', 'Startup collaborator matching'),
(7, 'SkillBridge', 'Education', 'Skills development and mentorship'),
(8, 'FarmConnect', 'Agritech', 'Direct farmer-to-market connections'),
(9, 'HealthTrack', 'Healthcare', 'Personal wellness tracking'),
(10, 'GreenRoute', 'Climate Tech', 'Sustainable transportation planning'),
(11, 'FinWise', 'Fintech', 'Small business financial planning'),
(12, 'SafeCampus', 'Education', 'Accessible campus navigation'),
(13, 'WasteWatch', 'Climate Tech', 'Waste collection optimization'),
(14, 'LegalEase', 'Technology', 'Legal workflow organization'),
(15, 'SolarSync', 'Climate Tech', 'Solar energy monitoring'),
(16, 'FoodRescue', 'Technology', 'Food surplus redistribution'),
(17, 'CareerPilot', 'Education', 'Career guidance and skill planning'),
(18, 'AirAware', 'Climate Tech', 'Community air quality monitoring'),
(19, 'LocalCraft', 'E-commerce', 'Digital storefronts for artisans'),
(20, 'LanguageLift', 'Education', 'Multilingual conversational learning');

CREATE TEMP TABLE seed_ids AS
SELECT
  number,
  (
    substr(md5('start-force-profile-2026-' || number),1,8) || '-' ||
    substr(md5('start-force-profile-2026-' || number),9,4) || '-' ||
    substr(md5('start-force-profile-2026-' || number),13,4) || '-' ||
    substr(md5('start-force-profile-2026-' || number),17,4) || '-' ||
    substr(md5('start-force-profile-2026-' || number),21,12)
  )::uuid AS idea_id
FROM seed_concepts;

INSERT INTO ideas (
  id, owner_id, title, description, category, stage,
  problem_statement, target_users, current_solution,
  problem_evidence, solution_description, how_it_works,
  unique_value, status, visibility, current_step
)
SELECT
  s.idea_id,
  'b38df59e-b438-458e-ae71-8efcab48b682'::uuid,
  c.title,
  c.concept || '. A proposed platform designed to improve accessibility, efficiency, and user experience.',
  c.category,
  CASE WHEN c.number % 3 = 0 THEN 'Prototype' ELSE 'Research' END,
  'Users face fragmented processes and limited access to tools for ' || lower(c.concept) || '.',
  'Individuals, organizations, and early adopters who need ' || lower(c.concept) || '.',
  'Existing workflows often rely on separate tools and manual processes.',
  'Concept-stage hypothesis. Field evidence has not yet been collected.',
  'Develop an accessible digital platform focused on ' || lower(c.concept) || '.',
  'Users create an account, configure their needs, and access relevant tools and progress information.',
  'An integrated, user-focused experience with practical workflows.',
  CASE WHEN c.number <= 12 THEN 'PUBLISHED' ELSE 'DRAFT' END,
  CASE WHEN c.number <= 12 THEN 'Public' ELSE 'Private' END,
  1
FROM seed_concepts c
JOIN seed_ids s USING (number)
WHERE NOT EXISTS (
  SELECT 1 FROM ideas i WHERE i.id = s.idea_id
);

INSERT INTO research_items (
  id, idea_id, type, title, source, relevance
)
SELECT
  (
    substr(md5('start-force-research-2026-' || s.number || '-' || n),1,8) || '-' ||
    substr(md5('start-force-research-2026-' || s.number || '-' || n),9,4) || '-' ||
    substr(md5('start-force-research-2026-' || s.number || '-' || n),13,4) || '-' ||
    substr(md5('start-force-research-2026-' || s.number || '-' || n),17,4) || '-' ||
    substr(md5('start-force-research-2026-' || s.number || '-' || n),21,12)
  )::uuid,
  s.idea_id,
  'Research Plan',
  CASE WHEN n = 1
    THEN 'Background literature review: ' || c.concept
    ELSE 'User validation research: ' || c.concept
  END,
  'Project research planning',
  'Proposed research activity; not a verified publication.'
FROM seed_ids s
JOIN seed_concepts c USING (number)
CROSS JOIN generate_series(1,2) AS n
WHERE EXISTS (
  SELECT 1 FROM ideas i WHERE i.id = s.idea_id
)
AND NOT EXISTS (
  SELECT 1 FROM research_items r
  WHERE r.id = (
    substr(md5('start-force-research-2026-' || s.number || '-' || n),1,8) || '-' ||
    substr(md5('start-force-research-2026-' || s.number || '-' || n),9,4) || '-' ||
    substr(md5('start-force-research-2026-' || s.number || '-' || n),13,4) || '-' ||
    substr(md5('start-force-research-2026-' || s.number || '-' || n),17,4) || '-' ||
    substr(md5('start-force-research-2026-' || s.number || '-' || n),21,12)
  )::uuid
);

COMMIT;

SELECT COUNT(*) AS owned_ideas
FROM ideas
WHERE owner_id = 'b38df59e-b438-458e-ae71-8efcab48b682';

SELECT title, status, visibility
FROM ideas
WHERE owner_id = 'b38df59e-b438-458e-ae71-8efcab48b682'
ORDER BY created_at DESC
LIMIT 25;
