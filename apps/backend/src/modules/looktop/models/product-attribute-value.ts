import { model } from '@medusajs/framework/utils';

export const ProductAttributeValue = model.define('looktop_product_attribute_value', {
  id: model.id().primaryKey(),
  product_id: model.text(),
  category_id: model.text(),
  attribute_key: model.text(),
  attribute_value: model.text(),
});
