import { createClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/database.types"

type Product = Database["public"]["Tables"]["products"]["Row"]
type ProductInsert = Database["public"]["Tables"]["products"]["Insert"]
type ProductUpdate = Database["public"]["Tables"]["products"]["Update"]

type Wholesaler = Database["public"]["Tables"]["wholesalers"]["Row"]
type WholesalerInsert = Database["public"]["Tables"]["wholesalers"]["Insert"]
type WholesalerUpdate = Database["public"]["Tables"]["wholesalers"]["Update"]

type Sale = Database["public"]["Tables"]["sales"]["Row"]
type SaleInsert = Database["public"]["Tables"]["sales"]["Insert"]

type StockAdjustment = Database["public"]["Tables"]["stock_adjustments"]["Row"]
type StockAdjustmentInsert = Database["public"]["Tables"]["stock_adjustments"]["Insert"]

type User = Database["public"]["Tables"]["users"]["Row"]

// Product Operations
export async function getProducts(): Promise<Product[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching products:", error)
    return []
  }

  return data || []
}

export async function getProductById(id: string): Promise<Product | null> {
  const supabase = createClient()
  const { data, error } = await supabase.from("products").select("*").eq("id", id).single()

  if (error) {
    console.error("Error fetching product:", error)
    return null
  }

  return data
}

export async function createProduct(
  product: Omit<ProductInsert, "id" | "created_at" | "updated_at" | "created_by">,
): Promise<Product | null> {
  const supabase = createClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("User not authenticated")

  const { data, error } = await supabase
    .from("products")
    .insert({
      ...product,
      created_by: user.id,
    })
    .select()
    .single()

  if (error) {
    console.error("Error creating product:", error)
    throw error
  }

  return data
}

export async function updateProduct(id: string, updates: ProductUpdate): Promise<Product | null> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("products")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single()

  if (error) {
    console.error("Error updating product:", error)
    throw error
  }

  return data
}

export async function deleteProduct(id: string): Promise<boolean> {
  const supabase = createClient()

  const { error } = await supabase.from("products").delete().eq("id", id)

  if (error) {
    console.error("Error deleting product:", error)
    return false
  }

  return true
}

// Wholesaler Operations
export async function getWholesalers(): Promise<Wholesaler[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("wholesalers").select("*").order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching wholesalers:", error)
    return []
  }

  return data || []
}

export async function createWholesaler(
  wholesaler: Omit<WholesalerInsert, "id" | "created_at" | "updated_at" | "created_by">,
): Promise<Wholesaler | null> {
  const supabase = createClient()

  try {
    console.log("[v0] Creating wholesaler with data:", wholesaler)

    const { data, error } = await supabase.from("wholesalers").insert(wholesaler).select().single()

    if (error) {
      console.error("[v0] Error creating wholesaler:", error)
      throw error
    }

    console.log("[v0] Successfully created wholesaler:", data)
    return data
  } catch (error) {
    console.error("[v0] Failed to create wholesaler:", error)
    throw error
  }
}

export async function updateWholesaler(id: string, updates: WholesalerUpdate): Promise<Wholesaler | null> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("wholesalers")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single()

  if (error) {
    console.error("Error updating wholesaler:", error)
    throw error
  }

  return data
}

export async function deleteWholesaler(id: string): Promise<boolean> {
  const supabase = createClient()

  const { error } = await supabase.from("wholesalers").delete().eq("id", id)

  if (error) {
    console.error("Error deleting wholesaler:", error)
    return false
  }

  return true
}

// Sales Operations
export async function getSales(): Promise<Sale[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("sales").select("*").order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching sales:", error)
    return []
  }

  return data || []
}

export async function createSale(sale: Omit<SaleInsert, "id" | "created_at" | "user_id">): Promise<Sale | null> {
  const supabase = createClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("User not authenticated")

  const { data, error } = await supabase
    .from("sales")
    .insert({
      ...sale,
      user_id: user.id,
    })
    .select()
    .single()

  if (error) {
    console.error("Error creating sale:", error)
    throw error
  }

  return data
}

// Stock Adjustment Operations
export async function getStockAdjustments(): Promise<StockAdjustment[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("stock_adjustments").select("*").order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching stock adjustments:", error)
    return []
  }

  return data || []
}

export async function createStockAdjustment(
  adjustment: Omit<StockAdjustmentInsert, "id" | "created_at" | "created_by">,
): Promise<StockAdjustment | null> {
  const supabase = createClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("User not authenticated")

  const { data, error } = await supabase
    .from("stock_adjustments")
    .insert({
      ...adjustment,
      created_by: user.id,
    })
    .select()
    .single()

  if (error) {
    console.error("Error creating stock adjustment:", error)
    throw error
  }

  return data
}

// User Operations
export async function getCurrentUser(): Promise<User | null> {
  const supabase = createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) return null

  // Get user profile from our users table
  const { data: userProfile } = await supabase.from("users").select("*").eq("id", user.id)

  if (!userProfile || userProfile.length === 0) return null
  if (userProfile.length > 1) {
    console.warn("Multiple user profiles found, using first one")
  }

  return userProfile[0]
}

// Legacy compatibility functions (to maintain existing API)
export function getFromLocalStorage(key: string): any {
  console.warn("getFromLocalStorage is deprecated. Use specific Supabase operations instead.")
  return null
}

export function saveToLocalStorage(key: string, data: any): void {
  console.warn("saveToLocalStorage is deprecated. Use specific Supabase operations instead.")
}

export function initializeLocalStorage(): void {
  console.warn("initializeLocalStorage is deprecated. Data is now managed by Supabase.")
}

// Utility function to update product stock after sale
export async function updateProductStock(productId: string, quantityChange: number): Promise<boolean> {
  const supabase = createClient()

  // Get current product
  const product = await getProductById(productId)
  if (!product) return false

  // Update stock
  const newStock = product.stock + quantityChange
  if (newStock < 0) return false // Prevent negative stock

  const { error } = await supabase
    .from("products")
    .update({
      stock: newStock,
      updated_at: new Date().toISOString(),
    })
    .eq("id", productId)

  if (error) {
    console.error("Error updating product stock:", error)
    return false
  }

  return true
}

// Batch update product stocks (for sales with multiple items)
export async function updateProductStocks(updates: { productId: string; quantityChange: number }[]): Promise<boolean> {
  try {
    const promises = updates.map((update) => updateProductStock(update.productId, update.quantityChange))

    const results = await Promise.all(promises)
    return results.every((result) => result === true)
  } catch (error) {
    console.error("Error updating product stocks:", error)
    return false
  }
}

// Admin check function
export async function isAdmin(): Promise<boolean> {
  const user = await getCurrentUser()
  return user?.role === "admin"
}
