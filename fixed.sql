SELECT id, created_at, amount_paise,
       SUM(amount_paise) OVER (
         PARTITION BY user_id
         ORDER BY created_at, id
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS balance_paise
FROM wallet_txn
WHERE user_id = 7
ORDER BY created_at, id;
