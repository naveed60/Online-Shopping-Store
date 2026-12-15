"use client";

import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PyramidLoader } from "@/components/ui/pyramid-loader";

import type { AdminProductFormInitialData } from "@/types/admin-product";

import { ProductVariantEditor, type VariantFormValue } from "./product-variant-editor";
import { variantConfigurationSchema } from "@/lib/product-variants";

type ProductFormState = {
  name: string;
  description: string;
  price: string;
  discountPercent: string;
  image: string;
  category: string;
  tags: string;
  inventory: string;
  rating: string;
  featured: boolean;
};
type CategoryNode = { id: string; name: string; slug: string; children: CategoryNode[] };

function flattenCategories(nodes: CategoryNode[], depth = 0): { slug: string; label: string; disabled: boolean }[] {
  return nodes.flatMap((node) => [
    { slug: node.slug, label: `${"— ".repeat(depth)}${node.name}`, disabled: node.children.length > 0 },
    ...flattenCategories(node.children, depth + 1),
  ]);
}

const defaultFormState: ProductFormState = {
  name: "",
  description: "",
  price: "0",
  discountPercent: "",
  image: "",
  category: "",
  tags: "",
  inventory: "25",
  rating: "4.5",
  featured: false,
};

const adminPageHeaderClass = "text-xs font-semibold uppercase tracking-[0.32em] text-[var(--admin-text-muted)]";
const adminCardClass =
  "relative rounded-[28px] border border-[var(--admin-border)] bg-[var(--admin-bg-elevated)] p-6 shadow-[var(--admin-shadow)]";
const adminLabelClass = "space-y-1 text-sm font-medium text-[var(--admin-text-soft)]";
const adminFieldClass =
  "w-full rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-soft)] px-4 py-3 text-sm text-[var(--admin-text)] outline-none transition placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-border-strong)] focus:ring-2 focus:ring-[var(--admin-ring)]";
const adminTextAreaClass = `${adminFieldClass} min-h-[120px]`;

function buildInitialState(initialData?: AdminProductFormInitialData): ProductFormState {
  if (!initialData) {
    return defaultFormState;
  }

  return {
    name: initialData.name,
    description: initialData.description,
    price: initialData.price.toString(),
    discountPercent: initialData.discountPercent?.toString() ?? "",
    image: initialData.image,
    category: initialData.category,
    tags: initialData.tags.join(", "),
    inventory: initialData.inventory.toString(),
    rating: initialData.rating.toString(),
    featured: initialData.featured,
  };
}

export function AdminProductForm({
  mode,
  productId,
  initialData,
}: {
  mode: "create" | "edit";
  productId?: string;
  initialData?: AdminProductFormInitialData;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [submittingProduct, setSubmittingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<ProductFormState>(() =>
    buildInitialState(initialData),
  );

  const initialVariants = (): VariantFormValue => ({ hasVariants: initialData?.hasVariants ?? false, colors: initialData?.colors ?? [], variants: initialData?.variants ?? [] });
  const [variantForm, setVariantForm] = useState<VariantFormValue>(initialVariants);
  const [variantsPending, setVariantsPending] = useState(false);
  const [uploadingVariants, setUploadingVariants] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const categoryOptions = useMemo(() => flattenCategories(categories), [categories]);

  useEffect(() => {
    fetch("/api/admin/categories").then((response) => response.ok ? response.json() : Promise.reject(new Error("Unable to load categories")))
      .then((payload) => setCategories(payload.categories ?? []))
      .catch(() => toast.error("Unable to load product categories"));
  }, []);

  const formTitle = useMemo(
    () => (mode === "edit" ? "Update product" : "Add a new product"),
    [mode],
  );

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) {
      return;
    }

    setUploadError(null);
    setUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch("/api/admin/uploads", {
        method: "POST",
        body: formData,
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(payload?.message ?? "Unable to upload image");
      }

      setProductForm((prev) => ({
        ...prev,
        image: payload?.url ?? prev.image,
      }));
      toast.success("Image uploaded");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to upload image";
      setUploadError(message);
      toast.error(message);
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleClear = () => {
    setProductForm(buildInitialState(initialData));
    setUploadError(null);
    setVariantForm(initialVariants());
    setVariantsPending(false);
    setEditorKey((key) => key + 1);
  };

  return (
    <div className={adminCardClass}>
      {submittingProduct && (
        <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[28px] bg-[color-mix(in_srgb,var(--admin-bg-elevated)_72%,transparent)] backdrop-blur-[2px]">
          <PyramidLoader
            size="md"
            label={mode === "edit" ? "Updating product..." : "Saving product..."}
          />
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className={adminPageHeaderClass}>Product catalog</p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-[var(--admin-text)]">{formTitle}</h2>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleClear}
          className="border-[var(--admin-border)] bg-[var(--admin-bg-soft)] text-[var(--admin-text)] hover:bg-[var(--admin-bg-elevated)]"
        >
          Clear
        </Button>
      </div>

      <form
        className="mt-6 space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (uploadingVariants || uploadingImage) return;
          if (variantForm.hasVariants && variantsPending) { toast.error("Generate / update combinations before saving your color or size changes."); return; }
          setSubmittingProduct(true);

          try {
            const configuration = variantConfigurationSchema.parse({ ...variantForm, colors: variantForm.colors.map((c) => ({ ...c, images: c.images.map((url) => url.trim()).filter(Boolean) })) });
            const tags = productForm.tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean);

            const isEditing = mode === "edit";
            if (isEditing && !productId) {
              throw new Error("Missing product id");
            }

            const response = await fetch(
              isEditing ? `/api/admin/products/${productId}` : "/api/admin/products",
              {
                method: isEditing ? "PATCH" : "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  ...configuration,
                  name: productForm.name,
                  description: productForm.description,
                  price: parseFloat(productForm.price),
                  discountPercent: productForm.discountPercent === "" ? null : Number(productForm.discountPercent),
                  image: productForm.image,
                  categorySlug: productForm.category,
                  tags,
                  inventory: Number(productForm.inventory),
                  featured: productForm.featured,
                  rating: parseFloat(productForm.rating),
                }),
              },
            );

            if (!response.ok) {
              const errorPayload = await response.json().catch(() => null);
              throw new Error(
                errorPayload?.message ??
                  (isEditing ? "Unable to update product" : "Unable to add product"),
              );
            }

            toast.success(isEditing ? "Product updated" : "Product added");
            router.push("/admin/products");
            router.refresh();
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Unable to save product",
            );
          } finally {
            setSubmittingProduct(false);
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileUpload}
        />

        <div className="grid gap-4 md:grid-cols-2">
          <label className={adminLabelClass}>
            Name
            <input
              type="text"
              required
              value={productForm.name}
              onChange={(event) =>
                setProductForm((prev) => ({
                  ...prev,
                  name: event.target.value,
                }))
              }
              className={adminFieldClass}
            />
          </label>
          <label className={adminLabelClass}>
            Price
            <input
              type="number"
              min={0}
              step="0.01"
              required
              value={productForm.price}
              onChange={(event) =>
                setProductForm((prev) => ({
                  ...prev,
                  price: event.target.value,
                }))
              }
              className={adminFieldClass}
            />
          </label>
          <label className={adminLabelClass}>
            Discount (%)
            <input
              type="number"
              min={0}
              max={99}
              step={1}
              value={productForm.discountPercent}
              onChange={(event) => setProductForm((prev) => ({ ...prev, discountPercent: event.target.value }))}
              className={adminFieldClass}
              placeholder="No discount"
            />
            <span className="text-xs text-[var(--admin-text-muted)]">Leave blank or enter 0 to show the regular price.</span>
          </label>
        </div>

        <label className={adminLabelClass}>
          Category <span className="text-rose-500">*</span>
          <select
            required
            value={productForm.category}
            onChange={(event) =>
              setProductForm((prev) => ({
                ...prev,
                category: event.target.value,
              }))
            }
            className={adminFieldClass}
          >
            <option value="" disabled>
              Select a category...
            </option>
            {categoryOptions.map((category) => (
              <option key={category.slug} value={category.slug} disabled={category.disabled}>
                {category.label}{category.disabled ? " (select a subcategory)" : ""}
              </option>
            ))}
          </select>
        </label>

        <label className={adminLabelClass}>
          Description
          <textarea
            required
            rows={3}
            value={productForm.description}
            onChange={(event) =>
              setProductForm((prev) => ({
                ...prev,
                description: event.target.value,
              }))
            }
            className={adminTextAreaClass}
          />
        </label>

        <div className="grid gap-4 md:grid-cols-2">
          <label className={adminLabelClass}>
            Image URL
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={productForm.image}
                  onChange={(event) =>
                    setProductForm((prev) => ({
                      ...prev,
                      image: event.target.value,
                    }))
                  }
                  className="flex-1 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-soft)] px-4 py-3 text-sm text-[var(--admin-text)] outline-none transition placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-border-strong)] focus:ring-2 focus:ring-[var(--admin-ring)]"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="whitespace-nowrap border-[var(--admin-border)] bg-[var(--admin-bg-elevated)] text-[var(--admin-text)] hover:bg-[var(--admin-bg-soft)]"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                >
                  {uploadingImage ? (
                    <span className="inline-flex items-center gap-2">
                      <PyramidLoader size="sm" />
                      Uploading...
                    </span>
                  ) : (
                    "Upload"
                  )}
                </Button>
              </div>
              {uploadError && (
                <p className="text-xs font-semibold text-rose-500">{uploadError}</p>
              )}
            </div>
          </label>

          <label className={adminLabelClass}>
            Inventory
            <input
              type="number"
              min={0}
              required
              disabled={variantForm.hasVariants}
              value={variantForm.hasVariants ? variantForm.variants.reduce((sum, v) => sum + (v.active ? v.inventory : 0), 0) : productForm.inventory}
              onChange={(event) =>
                setProductForm((prev) => ({
                  ...prev,
                  inventory: event.target.value,
                }))
              }
              className={adminFieldClass}
            />
          </label>
        </div>

        <ProductVariantEditor key={editorKey} value={variantForm} onChange={setVariantForm} basePrice={Number(productForm.price)} onUploading={setUploadingVariants} onPending={setVariantsPending} />

        <label className={adminLabelClass}>
          Tags (comma separated)
          <input
            type="text"
            value={productForm.tags}
            onChange={(event) =>
              setProductForm((prev) => ({
                ...prev,
                tags: event.target.value,
              }))
            }
            className={adminFieldClass}
          />
        </label>

        <div className="grid gap-4 md:grid-cols-2">
          <label className={adminLabelClass}>
            Rating
            <input
              type="number"
              min={0}
              max={5}
              step="0.1"
              required
              value={productForm.rating}
              onChange={(event) =>
                setProductForm((prev) => ({
                  ...prev,
                  rating: event.target.value,
                }))
              }
              className={adminFieldClass}
            />
          </label>

          <label className="flex items-center gap-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-soft)] px-4 py-3 text-sm font-medium text-[var(--admin-text-soft)]">
            <input
              type="checkbox"
              checked={productForm.featured}
              onChange={(event) =>
                setProductForm((prev) => ({
                  ...prev,
                  featured: event.target.checked,
                }))
              }
              className="h-4 w-4 rounded border border-[var(--admin-border)] accent-[var(--admin-accent)]"
            />
            Featured
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="submit"
            disabled={submittingProduct || uploadingImage || uploadingVariants}
            className="min-w-32 bg-[var(--admin-accent)] text-white shadow-[0_10px_24px_var(--admin-ring)] hover:bg-[var(--admin-accent-strong)]"
          >
            {submittingProduct
              ? (
                <span className="inline-flex items-center gap-2">
                  <PyramidLoader size="sm" />
                  {mode === "edit" ? "Updating..." : "Saving..."}
                </span>
              )
              : mode === "edit"
              ? "Update product"
              : "Add product"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="bg-transparent text-[var(--admin-text)] hover:bg-[var(--admin-bg-soft)]"
            onClick={() => router.push("/admin/products")}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
