-- Update plan_definitions with correct plans from website
DELETE FROM plan_definitions;

INSERT INTO plan_definitions (plan_name, price_usd, duration_days, rfp_daily_limit, description) VALUES
('Trial', 0, 7, 1, 'Free trial with limited access - 1 RFP total'),
('Starter', 3500, 7, 2, 'Perfect for freelancers and small projects - $35/week'),
('Professional', 7000, 7, 3, 'Ideal for growing startups - $70/week'),
('Business', 17500, 7, 4, 'For established businesses - $175/week'),
('Enterprise', 999999, NULL, NULL, 'Enterprise solution with unlimited access - Contact for pricing');