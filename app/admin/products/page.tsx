"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { isDemoModeClient } from "@/lib/demo/isDemoMode";
import { createClient } from "@/lib/supabase/client";

export default function ProductsManagement() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState<any>(null);

  useEffect(() => {
    fetchProducts();
  }, [search]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      if (isDemoModeClient()) {
        const params = search ? `?search=${encodeURIComponent(search)}` : '';
        const res = await fetch(`/api/admin/products${params}`);
        const data = await res.json();
        setProducts(data.products || []);
        return;
      }
      const supabase = createClient();
      let query = supabase
        .from("products")
        .select("*, inventory(available_quantity, low_stock_threshold)");

      if (search) {
        query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
      }

      const { data, error } = await query.order("created_at", { ascending: false });
      if (!error) setProducts(data || []);
    } catch (e) {
      console.error("Failed to fetch products", e);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (product: any = null) => {
    setEditProduct(product || {
      name: "",
      description: "",
      price: 0,
      category: "",
      image_url: "",
      is_active: true,
    });
    setShowModal(true);
  };

  const saveProduct = async () => {
    try {
      if (isDemoModeClient()) {
        setShowModal(false);
        setEditProduct(null);
        fetchProducts();
        return;
      }
      const supabase = createClient();
      if (editProduct.id) {
        // Update existing
        const { error } = await (supabase as any)
          .from("products")
          .update({
            name: editProduct.name,
            description: editProduct.description,
            base_price: parseFloat(editProduct.price),
            category: editProduct.category,
            image_url: editProduct.image_url,
            is_active: editProduct.is_active,
          })
          .eq("id", editProduct.id);
        if (error) throw error;
      } else {
        // Create new
        const slug = editProduct.name.toLowerCase().replace(/\s+/g, "-");
        const { error } = await (supabase as any)
          .from("products")
          .insert({
            name: editProduct.name,
            slug,
            description: editProduct.description,
            base_price: parseFloat(editProduct.price),
            category: editProduct.category,
            image_url: editProduct.image_url,
            is_active: editProduct.is_active,
          });
        if (error) throw error;
      }
      setShowModal(false);
      setEditProduct(null);
      fetchProducts();
    } catch (e) {
      console.error("Failed to save product", e);
    }
  };

  const deleteProduct = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      if (isDemoModeClient()) {
        setProducts((prev) => prev.filter((p) => p.id !== id));
        return;
      }
      const supabase = createClient();
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
      fetchProducts();
    } catch (e) {
      console.error("Failed to delete product", e);
    }
  };

  const getStockBadge = (product: any) => {
    const inventory = product.inventory?.[0];
    if (!inventory) return <span className="text-gray-500 text-xs">No Inventory</span>;
    const qty = inventory.quantity || 0;
    const threshold = inventory.low_stock_threshold || 5;
    if (qty === 0) return <span className="text-red-600 font-semibold text-xs">Out of Stock</span>;
    if (qty <= threshold) return <span className="text-yellow-600 font-semibold text-xs">Low Stock ({qty})</span>;
    return <span className="text-green-600 text-xs">In Stock ({qty})</span>;
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Product Management</h1>
        <div className="flex gap-4">
          <button onClick={() => openEditModal()} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">+ Add Product</button>
          <Link href="/admin/dashboard" className="text-blue-600 hover:underline mt-2">← Dashboard</Link>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <input type="text" placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} className="w-full border rounded px-3 py-2" />
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="text-center p-8">Loading products...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map(product => (
            <div key={product.id} className="bg-white rounded-lg shadow-md overflow-hidden">
              <img src={product.image_url || "/placeholder.png"} alt={product.name} className="w-full h-48 object-cover" />
              <div className="p-4">
                <h3 className="font-bold text-lg mb-2">{product.name}</h3>
                <p className="text-gray-600 text-sm mb-2 line-clamp-2">{product.description}</p>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xl font-bold text-green-600">${product.base_price}</span>
                  {getStockBadge(product)}
                </div>
                <div className="flex justify-between items-center">
                  <span className={`text-xs px-2 py-1 rounded ${product.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}`}>
                    {product.is_active ? "Active" : "Inactive"}
                  </span>
                  <div className="flex gap-2">
                    <button onClick={() => openEditModal(product)} className="text-blue-600 hover:underline text-sm">Edit</button>
                    <button onClick={() => deleteProduct(product.id)} className="text-red-600 hover:underline text-sm">Delete</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit/Create Modal */}
      {showModal && editProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4">{editProduct.id ? "Edit Product" : "Create Product"}</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <input type="text" value={editProduct.name} onChange={e => setEditProduct({ ...editProduct, name: e.target.value })} className="w-full border rounded px-3 py-2" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea value={editProduct.description} onChange={e => setEditProduct({ ...editProduct, description: e.target.value })} className="w-full border rounded px-3 py-2" rows={3} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Price</label>
                  <input type="number" step="0.01" value={editProduct.price} onChange={e => setEditProduct({ ...editProduct, price: e.target.value })} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Category</label>
                  <input type="text" value={editProduct.category} onChange={e => setEditProduct({ ...editProduct, category: e.target.value })} className="w-full border rounded px-3 py-2" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Image URL</label>
                <input type="text" value={editProduct.image_url} onChange={e => setEditProduct({ ...editProduct, image_url: e.target.value })} className="w-full border rounded px-3 py-2" />
              </div>

              <div className="flex items-center gap-2">
                <input type="checkbox" checked={editProduct.is_active} onChange={e => setEditProduct({ ...editProduct, is_active: e.target.checked })} className="w-4 h-4" />
                <label className="text-sm font-medium">Active</label>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button onClick={saveProduct} className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Save</button>
              <button onClick={() => { setShowModal(false); setEditProduct(null); }} className="flex-1 bg-gray-300 px-4 py-2 rounded hover:bg-gray-400">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
