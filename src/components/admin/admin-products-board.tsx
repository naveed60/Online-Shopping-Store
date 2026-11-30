"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Eye, PencilLine, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PyramidLoader } from "@/components/ui/pyramid-loader";

import type { AdminProductSummary } from "@/types/admin-product";

const iconButtonClass =
  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--admin-border)] bg-[var(--admin-bg-elevated)] text-[var(--admin-text)] transition hover:border-[var(--admin-border-strong)] hover:bg-[var(--admin-bg-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--admin-accent)]";
const iconDangerButtonClass =
  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-rose-500/25 bg-[var(--admin-bg-elevated)] text-rose-500 transition hover:border-rose-500/50 hover:bg-rose-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500";

export function AdminProductsBoard() {
  const [catalog, setCatalog] = useState<AdminProductSummary[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [viewingProduct, setViewingProduct] = useState<AdminProductSummary | null>(
    null,
  );
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  const refreshProducts = useCallback(async (requestedPage = page) => {
    setLoadingProducts(true);

    try {
      const response = await fetch(`/api/admin/products?page=${requestedPage}`, {
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(payload?.message ?? "Unable to load products");
      }

      setCatalog(payload?.products ?? []);
      setPageSize(payload?.pagination?.pageSize ?? 10);
      setTotal(payload?.pagination?.total ?? 0);
      setTotalPages(payload?.pagination?.totalPages ?? 1);
      setPage(payload?.pagination?.page ?? requestedPage);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load products",
      );
    } finally {
      setLoadingProducts(false);
    }
  }, [page]);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  const handleDeleteProduct = async (product: AdminProductSummary) => {
    if (!confirm(`Remove "${product.name}" from the catalog? Existing orders will be retained.`)) {
      return;
    }

    setDeletingProductId(product.id);

    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(payload?.message ?? "Unable to delete product");
      }

      toast.success("Product removed from the catalog");
      await refreshProducts();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete product",
      );
    } finally {
      setDeletingProductId(null);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[var(--admin-text-muted)]">
            Catalog
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--admin-text)]">
            Products
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshProducts()}
            className="border-[var(--admin-border)] bg-[var(--admin-bg-elevated)] text-[var(--admin-text)] hover:bg-[var(--admin-bg-soft)]"
          >
            Refresh
          </Button>
          <Link
            href="/admin/products/add"
            className="inline-flex items-center justify-center rounded-full bg-[var(--admin-accent)] px-4 py-2 text-sm font-medium text-white shadow-[0_10px_24px_var(--admin-ring)] transition hover:bg-[var(--admin-accent-strong)]"
          >
            Add product
          </Link>
        </div>
      </div>

      <section className="rounded-[28px] border border-[var(--admin-border)] bg-[var(--admin-bg-elevated)] p-6 shadow-[var(--admin-shadow)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-[var(--admin-text-soft)]">All products</p>
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--admin-text-muted)]">
            {total} total
          </span>
        </div>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-[var(--admin-border)]">
          {loadingProducts ? (
            <div className="flex justify-center py-8">
              <PyramidLoader size="md" label="Loading products..." />
            </div>
          ) : catalog.length === 0 ? (
            <div className="m-4 rounded-[24px] border border-dashed border-[var(--admin-border)] bg-[var(--admin-bg-soft)] p-6">
              <p className="text-sm text-[var(--admin-text-soft)]">No products found.</p>
              <Link
                href="/admin/products/add"
                className="mt-3 inline-flex text-sm font-semibold text-[var(--admin-accent)]"
              >
                Add your first product
              </Link>
            </div>
          ) : (
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[var(--admin-bg-soft)] text-xs uppercase tracking-wider text-[var(--admin-text-muted)]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Image</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Product</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Price</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Rating</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {catalog.map((product) => (
                  <tr key={product.id} className="bg-[var(--admin-bg-elevated)] transition hover:bg-[var(--admin-bg-soft)]">
                    <td className="px-4 py-3">
                      <div className="h-12 w-12 overflow-hidden rounded-lg bg-[var(--admin-bg-soft)]">
                        {product.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                        ) : <span className="flex h-full items-center justify-center text-[10px] text-[var(--admin-text-muted)]">No image</span>}
                      </div>
                    </td>
                    <th scope="row" className="max-w-[420px] px-4 py-3 font-semibold text-[var(--admin-text)]">{product.name}</th>
                    <td className="whitespace-nowrap px-4 py-3 text-[var(--admin-text-soft)]">{product.priceLabel}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-[var(--admin-text-soft)]">★ {product.rating.toFixed(1)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setViewingProduct(product)}
                    className={iconButtonClass}
                    aria-label={`View ${product.name}`}
                    title={`View ${product.name}`}
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <Link
                    href={`/admin/products/${product.id}/edit`}
                    className={iconButtonClass}
                    aria-label={`Edit ${product.name}`}
                    title={`Edit ${product.name}`}
                  >
                    <PencilLine className="h-4 w-4" />
                  </Link>
                  <Button
                    size="sm"
                    variant="ghost"
                    className={iconDangerButtonClass}
                    disabled={deletingProductId === product.id}
                    onClick={() => handleDeleteProduct(product)}
                    aria-label={`Remove ${product.name} from catalog`}
                    title={`Remove ${product.name} from catalog`}
                  >
                    {deletingProductId === product.id ? (
                      <span className="inline-flex items-center gap-2">
                        <PyramidLoader size="xs" />
                      </span>
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!loadingProducts && total > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--admin-text-soft)]" aria-live="polite">
              Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} products
            </p>
            <nav aria-label="Product pages" className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="border-[var(--admin-border)] bg-[var(--admin-bg-elevated)] text-[var(--admin-text)] hover:bg-[var(--admin-bg-soft)]"
              >
                Previous
              </Button>
              <span className="min-w-24 text-center text-sm text-[var(--admin-text-soft)]" aria-current="page">
                Page {page} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                className="border-[var(--admin-border)] bg-[var(--admin-bg-elevated)] text-[var(--admin-text)] hover:bg-[var(--admin-bg-soft)]"
              >
                Next
              </Button>
            </nav>
          </div>
        )}
      </section>

      {viewingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-10 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-[28px] border border-[var(--admin-border)] bg-[var(--admin-bg-elevated)] p-6 shadow-[0_24px_60px_rgba(15,23,42,0.28)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.4em] text-[var(--admin-text-muted)]">Product preview</p>
                <h3 className="text-xl font-semibold tracking-tight text-[var(--admin-text)]">{viewingProduct.name}</h3>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setViewingProduct(null)}
                className="bg-transparent text-[var(--admin-text)] hover:bg-[var(--admin-bg-soft)]"
              >
                Close
              </Button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-[var(--admin-bg-soft)]">
                {viewingProduct.image ? (
                  // Next/Image is not suitable here because URLs can be arbitrary admin-provided links.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={viewingProduct.image}
                    alt={viewingProduct.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs font-semibold uppercase tracking-[0.3em] text-[var(--admin-text-muted)]">
                    No image
                  </div>
                )}
              </div>

              <div className="space-y-2 text-sm text-[var(--admin-text-soft)]">
                <p>{viewingProduct.description}</p>
                <p>Price: {viewingProduct.priceLabel}</p>
                <p>Inventory: {viewingProduct.inventory}</p>
                <p>Rating: {viewingProduct.rating.toFixed(1)}</p>
                <div className="flex flex-wrap gap-2">
                  {viewingProduct.tags.map((tag) => (
                    <span
                      key={`${viewingProduct.id}-${tag}-preview`}
                      className="rounded-full border border-[var(--admin-border)] px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-[var(--admin-text)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
