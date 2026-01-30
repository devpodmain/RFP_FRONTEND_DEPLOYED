-- Update plan pricing to match website better
UPDATE plan_definitions SET 
  price_usd = 5000,
  description = 'Perfect for freelancers and small projects - $50/week'
WHERE plan_name = 'Starter';

UPDATE plan_definitions SET 
  price_usd = 10000,
  description = 'Ideal for growing startups - $100/week'
WHERE plan_name = 'Professional';

UPDATE plan_definitions SET 
  price_usd = 25000,
  description = 'For established businesses - $250/week'
WHERE plan_name = 'Business';