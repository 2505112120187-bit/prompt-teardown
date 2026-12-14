CREATE TABLE wallet_txn (id int PRIMARY KEY, user_id int, created_at timestamp, amount_paise bigint, note text);
INSERT INTO wallet_txn VALUES
(101,7,'2026-10-01 09:00:00', 50000,'add money'),
(102,7,'2026-10-02 18:30:00',-12000,'electricity bill'),
(103,7,'2026-10-03 10:15:00',-20000,'merchant payment'),
(104,7,'2026-10-03 10:15:00',  2000,'cashback on 103'),
(105,7,'2026-10-04 08:05:00', -5000,'mobile recharge');
