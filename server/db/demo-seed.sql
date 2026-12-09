-- Optional hackathon records. Stable keys make a second run safe.
INSERT INTO users(user_id,full_name,phone_number,role,district) VALUES
('11111111-1111-4111-8111-111111111101','Kamal Perera','+94771001001','FARMER','Matale'),
('11111111-1111-4111-8111-111111111102','Nimali Jayawardena','+94771001002','FARMER','Matale'),
('11111111-1111-4111-8111-111111111104','Rohan Wijesinghe','+94771001004','FARMER','Galle'),
('22222222-2222-4222-8222-222222222201','Dr. Ruwan Bandara','+94712002001','QA_OFFICER','Matale'),
('33333333-3333-4333-8333-333333333301','Ceylon Spice Exports','+94112303001','EXPORTER','Colombo'),
('44444444-4444-4444-8444-444444444401','Island Produce Buyers','+94112304001','AGENT','Matale'),
('55555555-5555-4555-8555-555555555501','Overseas Spice Trading','+94112305001','FOREIGN_BUYER','Galle')
ON CONFLICT DO NOTHING;
INSERT INTO crop_listings(listing_id,farmer_id,crop_type,quantity_kg,unit_price_lkr,location,district,status,grade,qa_officer_id,verified_at)
VALUES ('66666666-6666-4666-8666-666666666601','11111111-1111-4111-8111-111111111101','Tomato',180,170,ST_SetSRID(ST_MakePoint(80.62,7.47),4326),'Matale','AVAILABLE','A','22222222-2222-4222-8222-222222222201',CURRENT_TIMESTAMP),
('66666666-6666-4666-8666-666666666602','11111111-1111-4111-8111-111111111102','Green beans',240,300,ST_SetSRID(ST_MakePoint(80.64,7.29),4326),'Kandy','PENDING_QA','PENDING',null,null)
ON CONFLICT DO NOTHING;
INSERT INTO export_hub_lots(lot_id,hub_name,district,crop_type,current_weight_kg,status,qr_certificate_code)
VALUES('77777777-7777-4777-8777-777777777701','Galle Cinnamon & Spice Hub','Galle','Cinnamon',1000,'READY_FOR_SALE','GOVI-EXP-GAL-CINN-2026A1'),
('77777777-7777-4777-8777-777777777702','Matale Spice Consolidation Hub','Matale','Black Pepper',0,'COLLECTING','GOVI-EXP-MAT-PEPPER-DEMO')
ON CONFLICT DO NOTHING;
INSERT INTO export_lot_contributions(contribution_id,lot_id,farmer_id,qa_officer_id,hub_name,crop_type,estimated_weight_kg,verified_weight_kg,moisture_pct,grade,verification_status,verified_at)
VALUES ('88888888-8888-4888-8888-888888888801','77777777-7777-4777-8777-777777777701','11111111-1111-4111-8111-111111111104','22222222-2222-4222-8222-222222222201','Galle Cinnamon & Spice Hub','Cinnamon',600,600,11,'A','POOLED',CURRENT_TIMESTAMP),
('88888888-8888-4888-8888-888888888802','77777777-7777-4777-8777-777777777701','11111111-1111-4111-8111-111111111101','22222222-2222-4222-8222-222222222201','Galle Cinnamon & Spice Hub','Cinnamon',400,400,12,'A','POOLED',CURRENT_TIMESTAMP),
('88888888-8888-4888-8888-888888888803','77777777-7777-4777-8777-777777777702','11111111-1111-4111-8111-111111111102',null,'Matale Spice Consolidation Hub','Black Pepper',280,null,null,null,'PENDING_QA',null)
ON CONFLICT DO NOTHING;
INSERT INTO agri_resources(resource_id,owner_id,title,district,resource_type,rate_lkr,rate_unit)
VALUES('99999999-9999-4999-8999-999999999901','11111111-1111-4111-8111-111111111101','Four-wheel tractor','Matale','EQUIPMENT',6500,'PER_DAY'),
('99999999-9999-4999-8999-999999999902','11111111-1111-4111-8111-111111111104','Cinnamon harvesting crew','Galle','LABOUR',8000,'PER_DAY')
ON CONFLICT DO NOTHING;
INSERT INTO market_prices(price_id,economic_center,crop_type,min_price_lkr,max_price_lkr,price_date) VALUES
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1','Dambulla','Tomato',580,630,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2','Peliyagoda','Tomato',600,650,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03','Dambulla','Carrot',580,650,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04','Dambulla','Green beans',450,550,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05','Dambulla','Cabbage',450,500,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06','Dambulla','Pumpkin',90,120,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07','Peliyagoda','Carrot',600,650,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa08','Peliyagoda','Green beans',550,650,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa09','Peliyagoda','Cabbage',400,450,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10','Peliyagoda','Pumpkin',120,140,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11','Dambulla','Beetroot',530,600,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa12','Dambulla','Beetroot (Nuwara Eliya)',560,580,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa13','Dambulla','Knolkhol',380,400,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa14','Dambulla','Radish',70,100,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa15','Dambulla','Leeks',300,350,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa16','Dambulla','Ladies Fingers',60,80,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa17','Dambulla','Brinjals',250,300,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa18','Dambulla','Capsicum',800,900,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa19','Dambulla','Cucumber',50,80,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa20','Dambulla','Bitter Gourd',250,320,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa21','Dambulla','Snake Gourd',180,250,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa22','Dambulla','Luffa',280,320,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa23','Dambulla','Long Beans',150,200,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa24','Dambulla','Ash Plantains',180,220,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa25','Dambulla','Green Chillies',800,900,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa26','Dambulla','Lime',650,750,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa27','Dambulla','Sweet Potato',180,220,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa28','Dambulla','Manioc',80,110,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa29','Dambulla','Eggplant',400,450,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa30','Dambulla','Potato (Imported)',160,170,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa31','Dambulla','Potato (Nuwaraeliya)',380,390,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa32','Dambulla','Big Onion (Imported)',170,190,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa33','Peliyagoda','Beetroot',450,500,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa34','Peliyagoda','Beetroot (Nuwara Eliya)',550,600,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa35','Peliyagoda','Knolkhol',300,350,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa36','Peliyagoda','Radish',80,120,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa37','Peliyagoda','Leeks',220,250,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa38','Peliyagoda','Ladies Fingers',50,70,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa39','Peliyagoda','Brinjals',200,300,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa40','Peliyagoda','Capsicum',750,900,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa41','Peliyagoda','Cucumber',60,80,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa42','Peliyagoda','Bitter Gourd',400,500,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa43','Peliyagoda','Snake Gourd',160,200,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa44','Peliyagoda','Luffa',250,350,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa45','Peliyagoda','Long Beans',200,300,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa46','Peliyagoda','Ash Plantains',180,220,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa47','Peliyagoda','Green Chillies',500,600,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa48','Peliyagoda','Lime',800,900,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa49','Peliyagoda','Sweet Potato',280,300,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa50','Peliyagoda','Manioc',130,150,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa51','Peliyagoda','Eggplant',260,300,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa52','Peliyagoda','Potato (Imported)',160,350,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa53','Peliyagoda','Potato (Nuwaraeliya)',440,450,'2026-12-09'),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa54','Peliyagoda','Big Onion (Imported)',200,240,'2026-12-09')
ON CONFLICT (price_id) DO UPDATE SET
  min_price_lkr=EXCLUDED.min_price_lkr,
  max_price_lkr=EXCLUDED.max_price_lkr,
  price_date=EXCLUDED.price_date;
UPDATE market_prices
SET source_url='https://www.harti.gov.lk/assets/pdf/food_price/daily/eng/2026/December/Vegetable%20Pricenew%20ex1%282026.12.09%29.pdf'
WHERE price_date=DATE '2026-12-09';
INSERT INTO gov_agri_news(news_id,title,source_url,raw_content,ai_summaries,published_date)
VALUES('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1','Demo bulletin · Spice harvest preparation','https://doa.gov.lk/','Example bulletin for the hackathon workspace.',
'{"EN":"Keep harvest records for each spice batch submitted to the hub.","SI":"මධ්‍යස්ථානයට ලබා දෙන සෑම කුළුබඩු තොගයකම අස්වනු වාර්තා තබා ගන්න.","TA":"மையத்தில் ஒப்படைக்கும் ஒவ்வொரு மசாலாத் தொகுதிக்கும் அறுவடைப் பதிவுகளைப் பராமரிக்கவும்."}',CURRENT_DATE)
ON CONFLICT DO NOTHING;