const express = require('express');
const router = express.Router();
const db = require('../db');
const asyncHandler = require('../async-handler');

const PRODUCT_COLUMNS = ['product_key','sku','product_name','brand','unit_cost','selling_price','category_key','category_name','department'];
const CATEGORY_COLUMNS = ['category_key','category_name','department'];
const CUSTOMER_COLUMNS = ['customer_key','customer_code','full_name','email','segment','city','region','country'];
const CHANNEL_COLUMNS = ['channel_key','channel_name','platform','payment_method'];

router.get('/', asyncHandler(async (_req, res) => {
  const products = await db.all(`
    SELECT
      dp.product_key,
      dp.sku,
      dp.product_name,
      dp.brand,
      dp.unit_cost,
      dp.selling_price,
      dcat.category_key,
      dcat.category_name,
      dcat.department
    FROM Dim_Product dp
    JOIN Dim_Category dcat ON dp.category_key = dcat.category_key
    ORDER BY dp.product_key`, [], PRODUCT_COLUMNS);
  const categories = await db.all('SELECT * FROM Dim_Category ORDER BY category_key', [], CATEGORY_COLUMNS);
  const customers = await db.all('SELECT * FROM Dim_Customer ORDER BY customer_key', [], CUSTOMER_COLUMNS);
  const channels = await db.all('SELECT * FROM Dim_Channel ORDER BY channel_key', [], CHANNEL_COLUMNS);

  res.json({ products, categories, customers, channels });
}));

module.exports = router;