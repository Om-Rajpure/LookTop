import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { CATEGORIES } from '@looktop/config';

/**
 * Store endpoint to retrieve LookTop category-specific attribute metadata
 * for a given product handle or product ID from the LookTop extension module.
 */
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const { handle } = req.params as { handle?: string };
  const productId = (req.query?.product_id as string | undefined) || handle;

  if (!productId) {
    return res.status(400).json({
      error: {
        code: 'MISSING_PRODUCT_IDENTIFIER',
        message: 'Product handle or product_id is required.',
      },
    });
  }

  try {
    const looktopService = req.scope.resolve('looktopModuleService') as {
      listProductAttributeValues?: (filters: { product_id: string }) => Promise<
        Array<{
          product_id: string;
          category_id: string;
          attribute_key: string;
          attribute_value: string;
        }>
      >;
    };

    const attributes = looktopService.listProductAttributeValues
      ? await looktopService.listProductAttributeValues({ product_id: productId })
      : [];

    const category = attributes[0]
      ? CATEGORIES.find((cat) => cat.id === attributes[0].category_id)
      : undefined;

    return res.status(200).json({
      product_id: productId,
      category: category
        ? {
            id: category.id,
            name: category.name,
            handle: category.handle,
            hsnCode: category.hsnCode,
            defaultGSTRate: category.defaultGSTRate,
          }
        : null,
      attributes,
    });
  } catch (err) {
    return res.status(500).json({
      error: {
        code: 'ATTRIBUTE_LOOKUP_FAILED',
        message: err instanceof Error ? err.message : 'Unable to query product attributes.',
      },
    });
  }
};
