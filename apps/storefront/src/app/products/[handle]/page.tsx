import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getApprovedCustomerExperiences,
  getCategoryForProduct,
  getProductByHandle,
  getSimilarProducts,
  getSupportContactConfig,
} from '@/lib/catalog';
import { getAllCatalogProductsSync } from '@/lib/catalog-store';
import ProductDetailClient from '@/components/product/ProductDetailClient';

export const dynamic = 'force-dynamic';

interface ProductPageProps {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ variant?: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { handle } = await params;
  const liveCatalog = getAllCatalogProductsSync();
  const product = getProductByHandle(handle, liveCatalog);
  if (!product) {
    return {
      title: 'Product Not Found | LookTop',
    };
  }

  return {
    title: `${product.title} | LookTop`,
    description: `${product.title} (${product.category}) — ₹${product.price.toLocaleString(
      'en-IN'
    )}. Curated owned inventory with India-wide delivery and 7-day returns.`,
    alternates: {
      canonical: `/products/${product.handle}`,
    },
    openGraph: {
      title: `${product.title} | LookTop`,
      description: `${product.category} • ₹${product.price.toLocaleString('en-IN')}`,
      images: [product.image],
    },
  };
}

export default async function SingleProductPage({
  params,
  searchParams,
}: ProductPageProps) {
  const { handle } = await params;
  const resolvedSearchParams = await searchParams;
  const liveCatalog = getAllCatalogProductsSync();
  const product = getProductByHandle(handle, liveCatalog);

  if (!product) {
    notFound();
  }

  const categoryDefinition = getCategoryForProduct(product);
  const similarProducts = getSimilarProducts(product, 4, liveCatalog);
  const customerExperiences = getApprovedCustomerExperiences(product.id);
  const supportConfig = getSupportContactConfig();

  const storeBaseUrl =
    process.env.NEXT_PUBLIC_STORE_URL?.trim().replace(/\/+$/, '') || 'https://looktop.in';
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    image: product.gallery?.length ? product.gallery : [product.image],
    description: `${product.title} (${product.category}) curated owned inventory by LookTop.`,
    sku: product.variants?.[0]?.sku || product.id,
    brand: { '@type': 'Brand', name: 'LookTop' },
    offers: {
      '@type': 'Offer',
      url: `${storeBaseUrl}/products/${product.handle}`,
      priceCurrency: 'INR',
      price: product.price,
      availability:
        product.inStock && product.stockCount > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productSchema).replace(/</g, '\\u003c'),
        }}
      />
      <ProductDetailClient
        product={product}
        categoryDefinition={categoryDefinition}
        similarProducts={similarProducts}
        customerExperiences={customerExperiences}
        initialVariantId={resolvedSearchParams?.variant}
        supportConfig={supportConfig}
      />
    </>
  );
}
