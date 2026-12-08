-- ============================================================================
-- GoviRoute LK — Export Hub Seed Data (Sri Lankan Crops & Stakeholders)
-- ============================================================================

INSERT INTO users (user_id, full_name, phone_number, role, district, preferred_lang) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Kamal Perera', '+94771001001', 'FARMER', 'Matale', 'SI'),
  ('11111111-1111-4111-8111-111111111102', 'Nimali Jayawardena', '+94771001002', 'FARMER', 'Matale', 'SI'),
  ('11111111-1111-4111-8111-111111111103', 'Suresh Kumar', '+94771001003', 'FARMER', 'Kandy', 'TA'),
  ('11111111-1111-4111-8111-111111111104', 'Rohan Wijesinghe', '+94771001004', 'FARMER', 'Galle', 'SI'),
  ('22222222-2222-4222-8222-222222222201', 'Dr. Ruwan Bandara (Agri QA)', '+94712002001', 'QA_OFFICER', 'Matale', 'EN'),
  ('22222222-2222-4222-8222-222222222202', 'Anushka Silva (Agri QA)', '+94712002002', 'QA_OFFICER', 'Galle', 'SI'),
  ('33333333-3333-4333-8333-333333333301', 'Ceylon Spice Exports (Pvt) Ltd', '+94112303001', 'EXPORT_CO', 'Colombo', 'EN'),
  ('44444444-4444-4444-8444-444444444401', 'EuroSpice GmbH (Hamburg)', '+49401234567', 'FOREIGN_BUYER', 'International', 'EN')
ON CONFLICT (phone_number) DO NOTHING;
