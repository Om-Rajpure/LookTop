import { model } from '@medusajs/framework/utils';

export const CustomerWishlist = model.define('looktop_customer_wishlist', {
  id: model.id().primaryKey(),
  customer_id: model.text(),
  product_id: model.text(),
  variant_id: model.text().nullable(),
  added_at: model.dateTime(),
});
