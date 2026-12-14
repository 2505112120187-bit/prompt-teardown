SELECT id, created_at, amount_paise,
       SUM(amount_paise) OVER (PARTITION BY user_id ORDER BY created_at) AS balance_paise
FROM wallet_txn
ORDER BY created_at, id;
