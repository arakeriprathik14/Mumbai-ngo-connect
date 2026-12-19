-- Sample events so the Events page has something to show: some upcoming, some recent.
-- They are labelled "Sample" and flagged is_demo. They are NOT real NGO events.
-- Loaded by: cd server && npm run seed:demo
DELETE FROM events WHERE is_demo;
INSERT INTO events (ngo_id, title, event_date, venue, description, is_demo)
SELECT n.id, v.title, current_date + v.days, v.venue, v.descr, true
FROM (VALUES
  ('CRY - Child Rights and You','Sample: Stationery collection drive',5,'Sample venue, Lower Parel','Sample event showing how an upcoming NGO event appears on this page.'),
  ('Bombay SPCA','Sample: Adoption day',9,'Sample venue, Parel','Sample event showing how an upcoming NGO event appears on this page.'),
  ('Smile Foundation','Sample: Book donation day',12,'Sample venue, Vile Parle','Sample event showing how an upcoming NGO event appears on this page.'),
  ('Akshaya Chaitanya','Sample: Volunteer meal-packing morning',16,'Sample venue, Byculla','Sample event showing how an upcoming NGO event appears on this page.'),
  ('Shanti Avedna Sadan','Sample: Volunteer orientation',21,'Sample venue, Bandra','Sample event showing how an upcoming NGO event appears on this page.'),
  ('YUVA India','Sample: Youth volunteer meetup',27,'Sample venue, BKC','Sample event showing how an upcoming NGO event appears on this page.'),
  ('Smile Foundation','Sample: Book distribution drive',-4,'Sample venue, Vile Parle','Sample past event showing how Recent events appear on this page.'),
  ('CRY - Child Rights and You','Sample: School supplies handover',-9,'Sample venue, Lower Parel','Sample past event showing how Recent events appear on this page.'),
  ('Bombay SPCA','Sample: Stray dog vaccination camp',-15,'Sample venue, Parel','Sample past event showing how Recent events appear on this page.'),
  ('Shanti Avedna Sadan','Sample: Volunteer training day',-22,'Sample venue, Bandra','Sample past event showing how Recent events appear on this page.'),
  ('Akshaya Chaitanya','Sample: Community meal drive',-30,'Sample venue, Byculla','Sample past event showing how Recent events appear on this page.'),
  ('Dignity Foundation','Sample: Senior citizens meetup',-38,'Sample venue, Mumbai','Sample past event showing how Recent events appear on this page.')
) AS v(ngo, title, days, venue, descr)
JOIN ngos n ON n.name = v.ngo;
