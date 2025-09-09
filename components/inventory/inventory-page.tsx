"use client"

import { useState, useEffect } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ProductsTable } from "@/components/inventory/products-table"
import { ProductForm } from "@/components/inventory/product-form"
import { StockAdjustmentForm } from "@/components/inventory/stock-adjustment-form"
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  createStockAdjustment,
  updateProductStock,
} from "@/lib/supabase-operations"
import { logInventoryAdd, logInventoryEdit, logStockAdjustment } from "@/lib/audit-logger"
import { useToast } from "@/components/ui/use-toast"

export function InventoryPage() {
  const [products, setProducts] = useState<any[]>([])
  const [filteredProducts, setFilteredProducts] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [showProductForm, setShowProductForm] = useState(false)
  const [showAdjustmentForm, setShowAdjustmentForm] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const loadProducts = async () => {
    try {
      setIsLoading(true)
      const productsData = await getProducts()
      setProducts(productsData)
      setFilteredProducts(productsData)
    } catch (error) {
      console.error("Error loading products:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load products",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
  }, [])

  // Filter products based on search query and category
  useEffect(() => {
    let filtered = [...products]

    if (searchQuery) {
      filtered = filtered.filter((product) => product.name.toLowerCase().includes(searchQuery.toLowerCase()))
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((product) => product.category === categoryFilter)
    }

    setFilteredProducts(filtered)
  }, [products, searchQuery, categoryFilter])

  // Get unique categories for filter
  const categories = ["all", ...new Set(products.map((product) => product.category))]

  const handleAddProduct = async (newProduct: any) => {
    try {
      setIsLoading(true)
      const createdProduct = await createProduct({
        name: newProduct.name,
        category: newProduct.category,
        packaging: newProduct.packaging,
        price: newProduct.price,
        stock: newProduct.stock || 0,
        low_stock_threshold: newProduct.lowStockThreshold || 10,
        expiry_date: newProduct.expiryDate,
        image: newProduct.image,
      })

      if (createdProduct) {
        await loadProducts() // Refresh the list
        await logInventoryAdd(createdProduct)
        toast({
          title: "Success",
          description: "Product added successfully",
        })
      }
      setShowProductForm(false)
    } catch (error: any) {
      console.error("Error adding product:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to add product",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleEditProduct = async (updatedProduct: any) => {
    try {
      setIsLoading(true)
      const result = await updateProduct(updatedProduct.id, {
        name: updatedProduct.name,
        category: updatedProduct.category,
        packaging: updatedProduct.packaging,
        price: updatedProduct.price,
        stock: updatedProduct.stock,
        low_stock_threshold: updatedProduct.lowStockThreshold,
        expiry_date: updatedProduct.expiryDate,
        image: updatedProduct.image,
      })

      if (result) {
        await loadProducts() // Refresh the list
        await logInventoryEdit(result, { action: "product_updated" })
        toast({
          title: "Success",
          description: "Product updated successfully",
        })
      }
      setSelectedProduct(null)
      setShowProductForm(false)
    } catch (error: any) {
      console.error("Error updating product:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update product",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteProduct = async (productId: string) => {
    try {
      setIsLoading(true)
      const success = await deleteProduct(productId)

      if (success) {
        await loadProducts() // Refresh the list
        toast({
          title: "Success",
          description: "Product deleted successfully",
        })
      }
    } catch (error: any) {
      console.error("Error deleting product:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to delete product",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleStockAdjustment = async (adjustment: any) => {
    try {
      setIsLoading(true)

      // Update product stock
      const success = await updateProductStock(adjustment.productId, adjustment.quantity)

      if (success) {
        // Create stock adjustment record
        const product = products.find((p) => p.id === adjustment.productId)
        await createStockAdjustment({
          product_id: adjustment.productId,
          product_name: product?.name || "Unknown Product",
          quantity: adjustment.quantity,
          reason: adjustment.reason,
        })

        // Log the adjustment
        await logStockAdjustment({
          ...adjustment,
          productName: product?.name || "Unknown Product",
        })

        await loadProducts() // Refresh the list
        toast({
          title: "Success",
          description: "Stock adjusted successfully",
        })
      }

      setShowAdjustmentForm(false)
      setSelectedProduct(null)
    } catch (error: any) {
      console.error("Error adjusting stock:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to adjust stock",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
        <h2 className="text-3xl font-bold tracking-tight">Inventory Management</h2>
        <div className="flex space-x-2">
          <Button
            onClick={() => {
              setSelectedProduct(null)
              setShowProductForm(true)
            }}
            disabled={isLoading}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Product
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setSelectedProduct(null)
              setShowAdjustmentForm(true)
            }}
            disabled={isLoading}
          >
            Adjust Stock
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="max-w-sm"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category === "all" ? "All Categories" : category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <ProductsTable
          products={filteredProducts}
          onEdit={(product) => {
            setSelectedProduct(product)
            setShowProductForm(true)
          }}
          onDelete={handleDeleteProduct}
          onAdjustStock={(product) => {
            setSelectedProduct(product)
            setShowAdjustmentForm(true)
          }}
        />
      )}

      {showProductForm && (
        <ProductForm
          product={selectedProduct}
          onSave={selectedProduct ? handleEditProduct : handleAddProduct}
          onCancel={() => {
            setShowProductForm(false)
            setSelectedProduct(null)
          }}
        />
      )}

      {showAdjustmentForm && (
        <StockAdjustmentForm
          products={products}
          selectedProduct={selectedProduct}
          onSave={handleStockAdjustment}
          onCancel={() => {
            setShowAdjustmentForm(false)
            setSelectedProduct(null)
          }}
        />
      )}
    </div>
  )
}
