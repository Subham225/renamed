import React, { useState, useMemo, useEffect } from "react";
import {
  X,
  ShieldCheck,
  Database,
  ShoppingBag,
  PlusCircle,
  Trash2,
  Edit3,
  DollarSign,
  Layers,
  Plus,
  Check,
  Lock,
  ArrowRight,
  Table,
  Ticket,
  Tag,
  Search,
  ChevronUp,
  ChevronDown,
  Store,
} from "lucide-react";
import {
  Product,
  CategoryID,
  Coupon,
  Category,
  Slide,
  compressImageFile,
  cleanImageUrl,
  GalleryItem,
  StoreConfig,
  StoreConfigItem,
  FlowerCurationConfig,
  BirthdayCurationConfig,
  PlantCurationConfig,
  TastePickItem,
  DELIVERY_AGENTS,
  DeliveryAgent,
  isCakeProduct,
  hasExactCategoryTag,
  CAKE_SHAPES,
} from "../types";
import { ACCESSORY_ADDONS } from "../data";
import SubcategoryEditor from "./SubcategoryEditor";
import AdminVisualProductPicker from "./AdminVisualProductPicker";
import DeliveryConfigEditor from "./DeliveryConfigEditor";
import {
  subscribeToSellersFromFirestore,
  saveSellerToFirestore,
  deleteSellerFromFirestore,
} from "../services/dbService";

interface OrderItem {
  id?: string;
  name: string;
  quantity: number;
  price?: number;
  unitPrice?: number;
  lineTotal?: number;
  originalPrice?: number;
  options?: string;
  selectedShape?: string;
  photoUrl?: string;
  productImage?: string;
}

interface Order {
  id: string;
  items: OrderItem[];
  customerName?: string;
  customerPhone?: string;
  recipientName: string;
  recipientPhone: string;
  streetAddress: string;
  pincode?: string;
  city?: string;
  landmark?: string;
  paymentMode: string;
  paymentStatus?: "pending" | "completed" | "cod";
  itemsSubtotal?: number;
  deliveryFee?: number;
  couponCode?: string;
  couponDiscountType?: "flat" | "percentage";
  couponDiscountValue?: number;
  discountAmount?: number;
  total: number;
  status: string;
  estimatedDelivery?: string;
  date: string;
  deliveryDate?: string;
  deliveryTimeSlot?: string;
  assignedRiderId?: string;
  assignedRiderName?: string;
  deliveryAgentPicked?: boolean;
}

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  onUpdateOrderStatus: (
    orderId: string,
    status: string,
    estimatedDelivery?: string,
  ) => void;
  onUpdateOrderPaymentStatus: (
    orderId: string,
    paymentStatus: "pending" | "completed",
  ) => void;
  onAssignRider?: (orderId: string, riderId: string, riderName: string) => void;
  onDeleteOrder?: (orderId: string) => void;
  onClearAllOrders?: () => void;
  riders?: DeliveryAgent[];
  products: Product[];
  onAddProduct: (product: Product) => Promise<void> | void;
  onDeleteProduct: (productId: string) => Promise<void> | void;
  onUpdateProduct: (product: Product) => Promise<void> | void;
  onRestoreProducts?: () => Promise<void>;
  coupons: Coupon[];
  onAddCoupon: (coupon: Coupon) => Promise<void> | void;
  onDeleteCoupon: (code: string) => Promise<void> | void;
  onUpdateCoupon?: (coupon: Coupon) => Promise<void> | void;
  firebaseSyncError?: string | null;
  categories: Category[];
  onAddCategory: (category: Category) => Promise<void> | void;
  onDeleteCategory: (categoryId: string) => Promise<void> | void;
  onUpdateCategory?: (category: Category | Category[]) => Promise<void> | void;
  slides?: Slide[];
  onUpdateSlide?: (slide: Slide) => Promise<void> | void;
  onDeleteSlide?: (slideId: string) => Promise<void> | void;
  galleryItems?: GalleryItem[];
  onAddGalleryItem?: (item: GalleryItem) => Promise<void> | void;
  onDeleteGalleryItem?: (itemId: string) => Promise<void> | void;
  storeConfig?: StoreConfig;
  isStoreConfigLoaded?: boolean;
  onUpdateStoreConfig?: (config: StoreConfig) => Promise<void> | void;
  onDeleteRider?: (id: string) => void;
}

type SaveBannerType = "saving" | "success" | "error";

function TastePickCurationTab({
  localConfig,
  setLocalConfig,
  onUpdateStoreConfig,
  onNotify,
  products,
}: {
  localConfig: StoreConfig | null;
  setLocalConfig: (config: StoreConfig) => void;
  onUpdateStoreConfig?: (config: StoreConfig) => Promise<void> | void;
  onNotify?: (type: SaveBannerType, text: string) => void;
  products: Product[];
}) {
  const defaultTastePickItems: TastePickItem[] = [
    { id: "taste_redvelvet", name: "Red Velvet", image: "https://images.unsplash.com/photo-1586788224331-947f68671caf?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_whiteforest", name: "White Forest", image: "https://images.unsplash.com/photo-1535141192574-5d4897c13636?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_strawberry", name: "Strawberry", image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_blueberry", name: "Blueberry", image: "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_rasmalai", name: "Rasmalai", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_fruit", name: "Fresh Fruit", image: "https://images.unsplash.com/photo-1599818815187-578500249870?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_mango", name: "Mango Delight", image: "https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_butterscotch", name: "Butterscotch Crunch", image: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_kitkat", name: "Kitkat & Gems", image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=400&q=80", productIds: [] },
  ];

  const currentCategories: TastePickItem[] = (localConfig?.tastePickCategories && localConfig.tastePickCategories.length > 0)
    ? localConfig.tastePickCategories
    : defaultTastePickItems;

  const [selectedCatId, setSelectedCatId] = useState<string>("taste_redvelvet");

  const activeCategory = currentCategories.find((c) => c.id === selectedCatId) || currentCategories[0];

  const updateCategory = (id: string, updatedFields: Partial<TastePickItem>) => {
    if (!localConfig) return;
    const cleanedFields = { ...updatedFields };
    if (cleanedFields.image !== undefined) {
      cleanedFields.image = cleanImageUrl(cleanedFields.image);
    }
    const updated = currentCategories.map((cat) =>
      cat.id === id ? { ...cat, ...cleanedFields } : cat
    );
    const updatedSubcategories: StoreConfigItem[] = updated.map((c) => ({
      id: c.id,
      name: c.name,
      image: cleanImageUrl(c.image),
      tag: c.name,
    }));
    const newConfig = {
      ...localConfig,
      tastePickCategories: updated,
      tastePickSubcategories: updatedSubcategories,
    };
    setLocalConfig(newConfig);
  };

  const handleSave = async () => {
    if (!localConfig) return;
    const cleanCats = currentCategories.map((c) => ({
      ...c,
      image: cleanImageUrl(c.image),
    }));
    const updatedSubcategories: StoreConfigItem[] = cleanCats.map((c) => ({
      id: c.id,
      name: c.name,
      image: c.image,
      tag: c.name,
    }));
    const newConfig = {
      ...localConfig,
      tastePickCategories: cleanCats,
      tastePickSubcategories: updatedSubcategories,
    };
    setLocalConfig(newConfig);
    if (onUpdateStoreConfig) {
      await onUpdateStoreConfig(newConfig);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-left">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-lg relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <span className="text-[10px] bg-pink-600 text-white font-extrabold px-2.5 py-1 rounded-full uppercase tracking-widest inline-block">
            YOUR TASTE, YOUR PICK CURATION
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            Manage 9 Flavor Categories & Featured Products
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl font-medium">
            Customize category names, replace images, and pick which products feature under each of the 9 "Your Taste, Your Pick" flavor cards on the cake landing page.
          </p>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: 9 Taste Pick List */}
        <div className="lg:col-span-5 bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">
              Flavor Categories
            </h3>
            <span className="text-[10px] font-bold text-pink-600 bg-pink-50 px-2.5 py-0.5 rounded-full">
              {currentCategories.length} Categories
            </span>
          </div>

          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {currentCategories.map((cat) => {
              const isSelected = cat.id === activeCategory.id;
              const productCount = cat.productIds?.length || 0;
              return (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCatId(cat.id)}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                    isSelected
                      ? "bg-pink-50/70 border-pink-500 shadow-xs"
                      : "bg-slate-50 border-slate-150 hover:bg-slate-100"
                  }`}
                >
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-white"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-black text-slate-900 truncate">{cat.name}</h4>
                    <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">
                      {productCount > 0 ? `🎯 ${productCount} assigned products` : "⚡ Keyword auto-matched"}
                    </span>
                  </div>
                  {isSelected && (
                    <div className="w-2.5 h-2.5 rounded-full bg-pink-600 shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Category Settings & Product Assignment */}
        <div className="lg:col-span-7 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase">
                Editing: <span className="text-pink-600">{activeCategory.name}</span>
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">ID: {activeCategory.id}</span>
            </div>
            <img
              src={activeCategory.image}
              alt={activeCategory.name}
              className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-xs"
            />
          </div>

          {/* 1. Category Details */}
          <div className="space-y-3">
            <div>
              <label className="text-[10px] text-slate-500 font-extrabold uppercase block mb-1">
                Category Title
              </label>
              <input
                type="text"
                value={activeCategory.name}
                onChange={(e) => updateCategory(activeCategory.id, { name: e.target.value })}
                className="w-full text-xs font-bold p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-500 font-extrabold uppercase block mb-1">
                Category Cover Image
              </label>
              <div className="space-y-2">
                <input
                  type="text"
                  value={activeCategory.image}
                  placeholder="https://images.unsplash.com/..."
                  onChange={(e) => updateCategory(activeCategory.id, { image: e.target.value })}
                  className="w-full text-xs font-mono p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                />

                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const inputEl = e.target;
                      if (inputEl.files && inputEl.files[0]) {
                        try {
                          const base64 = await compressImageFile(inputEl.files[0], 400, 0.5);
                          if (!localConfig) return;
                          const cleaned = cleanImageUrl(base64);
                          const updated = currentCategories.map((cat) =>
                            cat.id === activeCategory.id ? { ...cat, image: cleaned } : cat
                          );
                          const updatedSubcategories: StoreConfigItem[] = updated.map((c) => ({
                            id: c.id,
                            name: c.name,
                            image: cleanImageUrl(c.image),
                            tag: c.name,
                          }));
                          const nextConfig: StoreConfig = {
                            ...localConfig,
                            tastePickCategories: updated,
                            tastePickSubcategories: updatedSubcategories,
                          };
                          setLocalConfig(nextConfig);
                          if (onUpdateStoreConfig) {
                            await onUpdateStoreConfig(nextConfig);
                          }
                        } catch (err) {
                          console.error("Image upload failed:", err);
                          onNotify?.("error", "Image upload failed. Try a smaller photo.");
                        } finally {
                          inputEl.value = "";
                        }
                      }
                    }}
                    className="text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Featured Products (Left-to-Right Visual Cake Photo Picker) */}
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <div>
              <h4 className="text-xs font-black uppercase text-slate-900">
                Featured Cakes ({activeCategory.productIds?.length || 0} Selected)
              </h4>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                Slide left to right to browse cake photos and tap + Add to assign under "{activeCategory.name}".
              </p>
            </div>
            <AdminVisualProductPicker
              products={products}
              selectedIds={activeCategory.productIds || []}
              title={`"${activeCategory.name}"`}
              cakeOnlyDefault={true}
              onToggle={(pId) => {
                const current = activeCategory.productIds || [];
                const updated = current.includes(pId)
                  ? current.filter((id) => id !== pId)
                  : [...current, pId];
                updateCategory(activeCategory.id, { productIds: updated });
              }}
            />
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="bg-white border border-slate-200 rounded-3xl p-4 flex items-center justify-between shadow-sm">
        <p className="text-[11px] text-slate-500 font-medium">
          Save updates to Firestore. Changes will reflect instantly on the client cake landing page.
        </p>
        <button
          type="button"
          onClick={handleSave}
          className="px-6 py-3 bg-pink-600 hover:bg-pink-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-md transition-all cursor-pointer"
        >
          Save Taste Pick Curation
        </button>
      </div>
    </div>
  );
}

function CakesCurationTab({
  localConfig,
  setLocalConfig,
  onUpdateStoreConfig,
  onNotify,
  products = [],
}: {
  localConfig: StoreConfig | null;
  setLocalConfig: (config: StoreConfig) => void;
  onUpdateStoreConfig?: (config: StoreConfig) => Promise<void> | void;
  onNotify?: (type: SaveBannerType, text: string) => void;
  products?: Product[];
}) {
  const [activeSubTab, setActiveSubTab] = useState<"quick_circles" | "iconic_bake">("quick_circles");

  const defaultQuickCategories: StoreConfigItem[] = [
    { id: "cakes", name: "All Cakes", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80", tag: "cakes" },
    { id: "birthday", name: "Birthday Cakes", image: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=400&q=80", tag: "birthday" },
    { id: "anniversary", name: "Anniversary Cakes", image: "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=400&q=80", tag: "anniversary" },
    { id: "photo_cake", name: "Photo Cakes", image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=400&q=80", tag: "photo_cake" },
    { id: "heart_shape", name: "Heart Shape Cakes", image: "https://images.unsplash.com/photo-1586788224331-947f68671caf?auto=format&fit=crop&w=400&q=80", tag: "heart_shape" },
    { id: "kids_cake", name: "Kids Cakes", image: "https://images.unsplash.com/photo-1535141192574-5d4897c13636?auto=format&fit=crop&w=400&q=80", tag: "kids_cake" },
  ];

  const defaultIconicFlavors: StoreConfigItem[] = [
    { id: "taste_chocolate", name: "Chocolate Cakes", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_butterscotch", name: "Butterscotch Cakes", image: "https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_blackforest", name: "Black Forest Cakes", image: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_vanilla", name: "Vanilla Cakes", image: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_truffle", name: "Truffle Cakes", image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_pineapple", name: "Pineapple Cakes", image: "https://images.unsplash.com/photo-1562440499-64c9a111f713?auto=format&fit=crop&w=400&q=80" },
  ];

  const currentQuickCats = (localConfig?.quickCakeCategories && localConfig.quickCakeCategories.length > 0)
    ? localConfig.quickCakeCategories
    : defaultQuickCategories;

  const currentIconicFlavors = (localConfig?.iconicFlavors && localConfig.iconicFlavors.length > 0)
    ? localConfig.iconicFlavors
    : defaultIconicFlavors;

  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  const updateQuickCat = (index: number, updated: Partial<StoreConfigItem>) => {
    if (!localConfig) return;
    const list = [...currentQuickCats];
    const cleaned = { ...updated };
    if (cleaned.image !== undefined) {
      cleaned.image = cleanImageUrl(cleaned.image);
    }
    list[index] = { ...list[index], ...cleaned };
    setLocalConfig({ ...localConfig, quickCakeCategories: list });
  };

  const updateIconicFlavor = (index: number, updated: Partial<StoreConfigItem>) => {
    if (!localConfig) return;
    const list = [...currentIconicFlavors];
    const cleaned = { ...updated };
    if (cleaned.image !== undefined) {
      cleaned.image = cleanImageUrl(cleaned.image);
    }
    list[index] = { ...list[index], ...cleaned };
    setLocalConfig({ ...localConfig, iconicFlavors: list });
  };

  const addQuickCat = () => {
    if (!localConfig) return;
    const newCat: StoreConfigItem = {
      id: `cat_${Date.now()}`,
      name: "New Cake Category",
      image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80",
      tag: "cakes",
    };
    setLocalConfig({
      ...localConfig,
      quickCakeCategories: [...currentQuickCats, newCat],
    });
  };

  const addIconicFlavor = () => {
    if (!localConfig) return;
    const newFlavor: StoreConfigItem = {
      id: `taste_${Date.now()}`,
      name: "New Bake Flavor",
      image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80",
    };
    setLocalConfig({
      ...localConfig,
      iconicFlavors: [...currentIconicFlavors, newFlavor],
    });
  };

  const deleteQuickCat = (index: number) => {
    if (!localConfig) return;
    const list = currentQuickCats.filter((_, i) => i !== index);
    setLocalConfig({ ...localConfig, quickCakeCategories: list });
  };

  const deleteIconicFlavor = (index: number) => {
    if (!localConfig) return;
    const list = currentIconicFlavors.filter((_, i) => i !== index);
    setLocalConfig({ ...localConfig, iconicFlavors: list });
  };

  const handleSave = async () => {
    if (!localConfig) return;
    const cleanQuick = currentQuickCats.map((c) => ({
      ...c,
      image: cleanImageUrl(c.image),
    }));
    const cleanIconic = currentIconicFlavors.map((f) => ({
      ...f,
      image: cleanImageUrl(f.image),
    }));
    const newConfig = {
      ...localConfig,
      quickCakeCategories: cleanQuick,
      iconicFlavors: cleanIconic,
    };
    setLocalConfig(newConfig);
    if (onUpdateStoreConfig) {
      await onUpdateStoreConfig(newConfig);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-left">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-lg relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <span className="text-[10px] bg-pink-600 text-white font-extrabold px-2.5 py-1 rounded-full uppercase tracking-widest inline-block">
            CAKE LANDING CURATION
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            Manage Top Circle Tabs & Iconic Bake Flavors
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl font-medium">
            Edit the circular category icons and "Experience Our Iconic Bake" cards. Replace photos via URL or device upload, update titles, or add new items.
          </p>
        </div>
      </div>

      {/* Sub-Tabs Selector */}
      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveSubTab("quick_circles")}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition-all cursor-pointer ${
            activeSubTab === "quick_circles"
              ? "bg-pink-600 text-white shadow-sm"
              : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          ⭕ Top Circle Tabs ({currentQuickCats.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("iconic_bake")}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition-all cursor-pointer ${
            activeSubTab === "iconic_bake"
              ? "bg-pink-600 text-white shadow-sm"
              : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          🍰 Experience Our Iconic Bake ({currentIconicFlavors.length})
        </button>
      </div>

      {activeSubTab === "quick_circles" && (
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase">
                Top Circle Category Tabs ({currentQuickCats.length})
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold">
                These round icons appear directly below the top announcement banner on the cake landing page.
              </p>
            </div>
            <button
              type="button"
              onClick={addQuickCat}
              className="px-3.5 py-2 bg-pink-50 hover:bg-pink-100 text-pink-700 font-black text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border border-pink-200"
            >
              <Plus className="w-3.5 h-3.5" /> Add Circle Category
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentQuickCats.map((cat, idx) => (
              <div
                key={cat.id || idx}
                className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 space-y-3 relative group"
              >
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-pink-500 shrink-0 bg-white shadow-2xs">
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-slate-900 truncate">{cat.name}</h4>
                      <span className="text-[9px] font-mono text-slate-400 block truncate">ID: {cat.id}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteQuickCat(idx)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer shrink-0"
                    title="Remove category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="text-[10px] text-slate-500 font-extrabold uppercase block mb-1">
                    Category Display Title
                  </label>
                  <input
                    type="text"
                    value={cat.name}
                    onChange={(e) => updateQuickCat(idx, { name: e.target.value })}
                    className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-500 font-extrabold uppercase block mb-1">
                    Target Category Filter Key
                  </label>
                  <input
                    type="text"
                    value={cat.id}
                    onChange={(e) => updateQuickCat(idx, { id: e.target.value })}
                    placeholder="cakes / birthday / anniversary / photo_cake..."
                    className="w-full text-[10.5px] font-mono p-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-500 font-extrabold uppercase block mb-0.5">
                    Circle Photo Image URL
                  </label>
                  <input
                    type="text"
                    value={cat.image}
                    onChange={(e) => updateQuickCat(idx, { image: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full text-[10px] font-mono p-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                  />

                  <div>
                    <label className="text-[9px] text-pink-700 font-extrabold uppercase block mb-1">
                      Or Upload Image File from Local Device
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const inputEl = e.target;
                        if (inputEl.files && inputEl.files[0]) {
                          try {
                            setUploadingIdx(idx);
                            const base64 = await compressImageFile(inputEl.files[0], 400, 0.5);
                            if (localConfig) {
                              const list = [...currentQuickCats];
                              list[idx] = { ...list[idx], image: cleanImageUrl(base64) };
                              const nextConfig: StoreConfig = {
                                ...localConfig,
                                quickCakeCategories: list,
                              };
                              setLocalConfig(nextConfig);
                              if (onUpdateStoreConfig) {
                                await onUpdateStoreConfig(nextConfig);
                              }
                            }
                          } catch (err) {
                            console.error("Image compression failed:", err);
                            onNotify?.("error", "Image compression failed. Try a smaller photo.");
                          } finally {
                            setUploadingIdx(null);
                            inputEl.value = "";
                          }
                        }
                      }}
                      className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-black file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer"
                    />
                  </div>
                </div>

                {products.length > 0 && (
                  <AdminVisualProductPicker
                    products={products}
                    selectedIds={cat.productIds || []}
                    title={`"${cat.name}"`}
                    cakeOnlyDefault={true}
                    onToggle={(pId) => {
                      const currentPids = cat.productIds || [];
                      const nextPids = currentPids.includes(pId)
                        ? currentPids.filter((id) => id !== pId)
                        : [...currentPids, pId];
                      updateQuickCat(idx, { productIds: nextPids });
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSubTab === "iconic_bake" && (
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase">
                Experience Our Iconic Bake ({currentIconicFlavors.length})
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold">
                Manage Chocolate, Butterscotch, Black Forest, Vanilla, Truffle, Pineapple, etc. images.
              </p>
            </div>
            <button
              type="button"
              onClick={addIconicFlavor}
              className="px-3.5 py-2 bg-pink-50 hover:bg-pink-100 text-pink-700 font-black text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border border-pink-200"
            >
              <Plus className="w-3.5 h-3.5" /> Add Flavor
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentIconicFlavors.map((flavor, idx) => (
              <div
                key={flavor.id || idx}
                className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 space-y-3 relative group"
              >
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-pink-500 shrink-0 bg-white shadow-2xs">
                      <img
                        src={flavor.image}
                        alt={flavor.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-slate-900 truncate">{flavor.name}</h4>
                      <span className="text-[9px] font-mono text-slate-400 block truncate">ID: {flavor.id}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteIconicFlavor(idx)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer shrink-0"
                    title="Remove flavor"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="text-[10px] text-slate-500 font-extrabold uppercase block mb-1">
                    Flavor Display Name
                  </label>
                  <input
                    type="text"
                    value={flavor.name}
                    onChange={(e) => updateIconicFlavor(idx, { name: e.target.value })}
                    className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-500 font-extrabold uppercase block mb-1">
                    Target Filter ID
                  </label>
                  <input
                    type="text"
                    value={flavor.id}
                    onChange={(e) => updateIconicFlavor(idx, { id: e.target.value })}
                    placeholder="taste_chocolate / taste_butterscotch..."
                    className="w-full text-[10.5px] font-mono p-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-500 font-extrabold uppercase block mb-0.5">
                    Flavor Image URL
                  </label>
                  <input
                    type="text"
                    value={flavor.image}
                    onChange={(e) => updateIconicFlavor(idx, { image: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full text-[10px] font-mono p-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                  />

                  <div>
                    <label className="text-[9px] text-pink-700 font-extrabold uppercase block mb-1">
                      Or Upload Image File from Local Device
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const inputEl = e.target;
                        if (inputEl.files && inputEl.files[0]) {
                          try {
                            setUploadingIdx(idx);
                            const base64 = await compressImageFile(inputEl.files[0], 400, 0.5);
                            if (localConfig) {
                              const list = [...currentIconicFlavors];
                              list[idx] = { ...list[idx], image: cleanImageUrl(base64) };
                              const nextConfig: StoreConfig = {
                                ...localConfig,
                                iconicFlavors: list,
                              };
                              setLocalConfig(nextConfig);
                              if (onUpdateStoreConfig) {
                                await onUpdateStoreConfig(nextConfig);
                              }
                            }
                          } catch (err) {
                            console.error("Image compression failed:", err);
                            onNotify?.("error", "Image compression failed. Try a smaller photo.");
                          } finally {
                            setUploadingIdx(null);
                            inputEl.value = "";
                          }
                        }
                      }}
                      className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-black file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer"
                    />
                  </div>
                </div>

                {products.length > 0 && (
                  <AdminVisualProductPicker
                    products={products}
                    selectedIds={flavor.productIds || []}
                    title={`"${flavor.name}"`}
                    cakeOnlyDefault={true}
                    onToggle={(pId) => {
                      const currentPids = flavor.productIds || [];
                      const nextPids = currentPids.includes(pId)
                        ? currentPids.filter((id) => id !== pId)
                        : [...currentPids, pId];
                      updateIconicFlavor(idx, { productIds: nextPids });
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Save Button */}
      <div className="bg-white border border-slate-200 rounded-3xl p-4 flex items-center justify-between shadow-sm">
        <p className="text-[11px] text-slate-500 font-medium">
          Save updates to Firestore database. Changes will reflect live on the top circle tabs immediately.
        </p>
        <button
          type="button"
          onClick={handleSave}
          className="px-6 py-3 bg-pink-600 hover:bg-pink-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-md transition-all cursor-pointer"
        >
          Save Cakes Curation
        </button>
      </div>
    </div>
  );
}

function FlowersCurationTab({
  localConfig,
  setLocalConfig,
  onUpdateStoreConfig,
  onNotify,
  products = [],
}: {
  localConfig: StoreConfig | null;
  setLocalConfig: (config: StoreConfig) => void;
  onUpdateStoreConfig?: (config: StoreConfig) => Promise<void> | void;
  onNotify?: (type: SaveBannerType, text: string) => void;
  products?: Product[];
}) {
  const fc = localConfig?.flowerCuration || {};
  const [activeSubTab, setActiveSubTab] = useState<
    "hero" | "trending" | "type" | "color" | "collection" | "pairings" | "occasion" | "premium" | "banners"
  >("hero");

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const updateFC = (updated: Partial<FlowerCurationConfig>): StoreConfig | null => {
    if (!localConfig) return null;
    const newFC = { ...localConfig.flowerCuration, ...updated };
    const nextConfig: StoreConfig = { ...localConfig, flowerCuration: newFC };
    setLocalConfig(nextConfig);
    return nextConfig;
  };

  const handleSave = async () => {
    if (!localConfig) return;
    if (onUpdateStoreConfig) {
      await onUpdateStoreConfig(localConfig);
    }
  };

  const handleFileUpload = async (
    file: File,
    key: string,
    buildNextConfig: (base64: string) => StoreConfig | null
  ) => {
    try {
      setUploadingKey(key);
      const base64 = cleanImageUrl(await compressImageFile(file, 800, 0.6));
      const nextConfig = buildNextConfig(base64);
      if (nextConfig && onUpdateStoreConfig) {
        await onUpdateStoreConfig(nextConfig);
      }
    } catch (err) {
      console.error("Flowers image upload failed:", err);
      onNotify?.("error", "Image upload failed. Try a smaller JPG/PNG photo.");
    } finally {
      setUploadingKey(null);
    }
  };

  const defaultTrending: StoreConfigItem[] = [
    { id: "new_arrival", name: "New Arrival Flowers", image: "https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=400&q=80" },
    { id: "best_selling", name: "Best Selling Flowers", image: "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=400&q=80" },
    { id: "exclusive", name: "Exclusive Flowers", image: "https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=400&q=80" },
    { id: "bouquet", name: "Flowers Bouquet", image: "https://images.unsplash.com/photo-1591886960571-74d43a9d4166?auto=format&fit=crop&w=400&q=80" },
    { id: "arrangements", name: "Flower Arrangements", image: "https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=400&q=80" },
    { id: "combos", name: "Flower Combos", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?auto=format&fit=crop&w=400&q=80" },
  ];

  const defaultByType: StoreConfigItem[] = [
    { id: "roses", name: "Roses", image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=400&q=80" },
    { id: "orchids", name: "Orchids", image: "https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=400&q=80" },
    { id: "lilies", name: "Lilies", image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=400&q=80" },
    { id: "gerberas", name: "Gerberas", image: "https://images.unsplash.com/photo-1508784411316-02b8cd4d3a3a?auto=format&fit=crop&w=400&q=80" },
    { id: "carnations", name: "Carnations", image: "https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=400&q=80" },
    { id: "mixed", name: "Mixed Flowers", image: "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=400&q=80" },
  ];

  const defaultByColor: StoreConfigItem[] = [
    { id: "red", name: "Red", image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=400&q=80" },
    { id: "pink", name: "Pink", image: "https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=400&q=80" },
    { id: "yellow", name: "Yellow", image: "https://images.unsplash.com/photo-1508784411316-02b8cd4d3a3a?auto=format&fit=crop&w=400&q=80" },
    { id: "white", name: "White", image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=400&q=80" },
    { id: "purple", name: "Purple", image: "https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=400&q=80" },
    { id: "mixed_color", name: "Mixed", image: "https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=400&q=80" },
  ];

  const defaultByCollection: StoreConfigItem[] = [
    { id: "premium", name: "Premium Flowers", image: "https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=400&q=80" },
    { id: "basket", name: "Basket Arrangements", image: "https://images.unsplash.com/photo-1591886960571-74d43a9d4166?auto=format&fit=crop&w=400&q=80" },
    { id: "exotic", name: "Exotic Flowers", image: "https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=400&q=80" },
  ];

  const defaultLuxuryPairings: StoreConfigItem[] = [
    { id: "flowers_cakes", name: "Flowers & Cakes", image: "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?auto=format&fit=crop&w=400&q=80" },
    { id: "flowers_teddies", name: "Flowers & Teddies", image: "https://images.unsplash.com/photo-1559454403-b8fb88521f11?auto=format&fit=crop&w=400&q=80" },
    { id: "flowers_chocolates", name: "Flowers & Chocolates", image: "https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=400&q=80" },
    { id: "chocolates_bouquet", name: "Chocolates Bouquet", image: "https://images.unsplash.com/photo-1511389026070-a14ae610a1be?auto=format&fit=crop&w=400&q=80" },
  ];

  const defaultByOccasion: StoreConfigItem[] = [
    { id: "birthday", name: "Birthday", image: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=400&q=80" },
    { id: "anniversary", name: "Anniversary", image: "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=400&q=80" },
    { id: "love", name: "Love & Affection", image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=400&q=80" },
    { id: "wedding", name: "Wedding", image: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=80" },
    { id: "congrats", name: "Congratulations", image: "https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=400&q=80" },
    { id: "thank_you", name: "Thank you", image: "https://images.unsplash.com/photo-1508784411316-02b8cd4d3a3a?auto=format&fit=crop&w=400&q=80" },
    { id: "sympathy", name: "Sympathy", image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=400&q=80" },
    { id: "sorry", name: "I am sorry", image: "https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=400&q=80" },
  ];

  const defaultPremiumFlowers: StoreConfigItem[] = [
    { id: "premium_roses", name: "Luxury Red Roses", image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=400&q=80" },
    { id: "exotic_orchids", name: "Exotic Purple Orchids", image: "https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=400&q=80" },
    { id: "grand_lilies", name: "Grand White Lilies", image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=400&q=80" },
  ];

  const currentTrending = fc.trendingCategories?.length ? fc.trendingCategories : defaultTrending;
  const currentByType = fc.byTypeCategories?.length ? fc.byTypeCategories : defaultByType;
  const currentByColor = fc.byColorCategories?.length ? fc.byColorCategories : defaultByColor;
  const currentByCollection = fc.byCollectionCategories?.length ? fc.byCollectionCategories : defaultByCollection;
  const currentPairings = fc.luxuryPairings?.length ? fc.luxuryPairings : defaultLuxuryPairings;
  const currentByOccasion = fc.byOccasionCategories?.length ? fc.byOccasionCategories : defaultByOccasion;
  const currentPremiumFlowers = fc.premiumFlowersCategories?.length ? fc.premiumFlowersCategories : defaultPremiumFlowers;

  const renderCategoryListEditor = (
    title: string,
    list: StoreConfigItem[],
    onUpdateList: (newList: StoreConfigItem[]) => void
  ) => {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black uppercase text-slate-800">{title} ({list.length} Items)</h4>
          <button
            type="button"
            onClick={() => {
              const newItem: StoreConfigItem = {
                id: `item_${Date.now()}`,
                name: "New Item",
                image: "https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=400&q=80",
              };
              onUpdateList([...list, newItem]);
            }}
            className="px-3 py-1.5 bg-rose-50 text-rose-700 font-extrabold text-[10px] rounded-xl hover:bg-rose-100 uppercase"
          >
            + Add New
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((item, idx) => (
            <div key={item.id + idx} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-3 relative">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                <div className="flex items-center gap-2">
                  <img src={item.image} alt={item.name} className="w-10 h-10 object-cover rounded-lg border border-slate-200" />
                  <span className="font-extrabold text-xs text-slate-800">{item.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = list.filter((_, i) => i !== idx);
                    onUpdateList(next);
                  }}
                  className="text-red-500 hover:text-red-700 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="text-[9.5px] font-bold text-slate-500 uppercase block mb-0.5">Title Name</label>
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = { ...next[idx], name: e.target.value };
                    onUpdateList(next);
                  }}
                  className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="text-[9.5px] font-bold text-slate-500 uppercase block mb-0.5">Target Filter / Category ID</label>
                <input
                  type="text"
                  value={item.id}
                  placeholder="e.g. roses, orchids, birthday, plants, bouquet..."
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = { ...next[idx], id: e.target.value };
                    onUpdateList(next);
                  }}
                  className="w-full text-xs font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="text-[9.5px] font-bold text-slate-500 uppercase block mb-0.5">Image URL</label>
                <input
                  type="text"
                  value={item.image}
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = { ...next[idx], image: e.target.value };
                    onUpdateList(next);
                  }}
                  className="w-full text-[10px] font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="text-[9px] font-bold text-rose-700 uppercase block mb-0.5">Or Upload from Device</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const inputEl = e.target;
                    const file = inputEl.files?.[0];
                    if (file && localConfig) {
                      handleFileUpload(file, `list_${idx}`, (b64) => {
                        const next = [...list];
                        next[idx] = { ...next[idx], image: b64 };
                        onUpdateList(next);
                        // Also construct full config snapshot if caller didn't persist
                        if (!localConfig) return null;
                        const nextList = next;
                        const updatedFC = { ...localConfig.flowerCuration };
                        if (activeSubTab === "trending") updatedFC.trendingCategories = nextList;
                        else if (activeSubTab === "type") updatedFC.byTypeCategories = nextList;
                        else if (activeSubTab === "color") updatedFC.byColorCategories = nextList;
                        else if (activeSubTab === "collection") updatedFC.byCollectionCategories = nextList;
                        else if (activeSubTab === "premium") updatedFC.premiumFlowersCategories = nextList;
                        else if (activeSubTab === "pairings") updatedFC.luxuryPairings = nextList;
                        else if (activeSubTab === "occasion") updatedFC.byOccasionCategories = nextList;
                        return { ...localConfig, flowerCuration: updatedFC };
                      });
                    }
                    inputEl.value = "";
                  }}
                  className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-black file:bg-rose-50 file:text-rose-700"
                />
              </div>

              {/* Product Selector for specific products under this category */}
              {products.length > 0 && (
                <div className="pt-2 border-t border-slate-200/80">
                  <label className="text-[9.5px] font-bold text-slate-600 uppercase block mb-1">
                    Selected Products ({item.productIds?.length || 0})
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2 max-h-20 overflow-y-auto pr-1">
                    {(item.productIds || []).map((pId) => {
                      const pObj = products.find((p) => p.id === pId);
                      return (
                        <span
                          key={pId}
                          className="inline-flex items-center gap-1 text-[10px] bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-lg border border-rose-200"
                        >
                          {pObj ? pObj.name : pId}
                          <button
                            type="button"
                            onClick={() => {
                              const nextPids = (item.productIds || []).filter((id) => id !== pId);
                              const next = [...list];
                              next[idx] = { ...next[idx], productIds: nextPids };
                              onUpdateList(next);
                            }}
                            className="hover:text-red-700 font-extrabold ml-0.5"
                          >
                            ×
                          </button>
                        </span>
                      );
                    })}
                  </div>

                  <details className="group border border-slate-200 rounded-xl bg-white p-2">
                    <summary className="text-[10px] font-black uppercase text-rose-700 cursor-pointer select-none">
                      + Select Specific Products for "{item.name}"
                    </summary>
                    <div className="mt-2 space-y-1.5 max-h-40 overflow-y-auto pr-1 text-xs">
                      {products.map((p) => {
                        const isChecked = (item.productIds || []).includes(p.id);
                        return (
                          <label
                            key={p.id}
                            className="flex items-center justify-between p-1.5 hover:bg-slate-50 rounded-lg cursor-pointer border border-transparent hover:border-slate-100"
                          >
                            <div className="flex items-center gap-2 truncate">
                              <img src={p.image} className="w-6 h-6 object-cover rounded-md" alt="" />
                              <span className="font-bold text-[11px] text-slate-800 truncate">{p.name}</span>
                            </div>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                const current = item.productIds || [];
                                const nextPids = isChecked
                                  ? current.filter((id) => id !== p.id)
                                  : [...current, p.id];
                                const next = [...list];
                                next[idx] = { ...next[idx], productIds: nextPids };
                                onUpdateList(next);
                              }}
                              className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4 cursor-pointer"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </details>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-left mb-8">
      {/* Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-lg">
        <span className="text-[10px] bg-rose-600 text-white font-extrabold px-2.5 py-1 rounded-full uppercase tracking-widest inline-block mb-2">
          FLOWERS LANDING CURATION
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-white">
          Manage Flowers Page Layout & Images
        </h2>
        <p className="text-xs text-slate-300 font-medium mt-1">
          Edit Hero Banner, Trending Categories, By Type, By Color, By Collection, Luxury Pairings, Premium Flowers, Occasions, and Promo Banners.
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "hero", label: "Hero Banner" },
          { id: "trending", label: "Trending Categories" },
          { id: "type", label: "By Type" },
          { id: "color", label: "By Color" },
          { id: "collection", label: "By Collection" },
          { id: "premium", label: "Premium Flowers" },
          { id: "pairings", label: "Luxury Pairings" },
          { id: "occasion", label: "By Occasion" },
          { id: "banners", label: "Promo Banners" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id as any)}
            className={`px-3.5 py-2 text-xs font-black rounded-xl uppercase transition-all ${
              activeSubTab === tab.id
                ? "bg-rose-600 text-white shadow-md"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SUB-TAB CONTENTS */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
        {activeSubTab === "hero" && (
          <div className="space-y-4 max-w-2xl">
            <h3 className="text-xs font-black uppercase text-slate-800">Main Hero Banner</h3>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Banner Title</label>
              <input
                type="text"
                value={fc.heroBannerTitle || "Experience The Rare"}
                onChange={(e) => updateFC({ heroBannerTitle: e.target.value })}
                className="w-full text-xs font-bold p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Banner Subtitle</label>
              <input
                type="text"
                value={fc.heroBannerSubtitle || "Exotic Blooms, Unmatched Elegance"}
                onChange={(e) => updateFC({ heroBannerSubtitle: e.target.value })}
                className="w-full text-xs font-bold p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Banner Image URL</label>
              <input
                type="text"
                value={fc.heroBannerImage || "https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=1200&q=80"}
                onChange={(e) => updateFC({ heroBannerImage: e.target.value })}
                className="w-full text-xs font-mono p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[9.5px] font-bold text-rose-700 uppercase block mb-1">Or Upload Hero Image from Device</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const inputEl = e.target;
                  const file = inputEl.files?.[0];
                  if (file) {
                    handleFileUpload(file, "hero", (b64) => updateFC({ heroBannerImage: b64 }));
                  }
                  inputEl.value = "";
                }}
                className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-rose-50 file:text-rose-700"
              />
            </div>
          </div>
        )}

        {activeSubTab === "trending" && renderCategoryListEditor("Trending Categories", currentTrending, (list) => updateFC({ trendingCategories: list }))}

        {activeSubTab === "type" && renderCategoryListEditor("By Type Categories", currentByType, (list) => updateFC({ byTypeCategories: list }))}

        {activeSubTab === "color" && renderCategoryListEditor("By Color Categories", currentByColor, (list) => updateFC({ byColorCategories: list }))}

        {activeSubTab === "collection" && renderCategoryListEditor("By Collection Categories", currentByCollection, (list) => updateFC({ byCollectionCategories: list }))}

        {activeSubTab === "premium" && renderCategoryListEditor("Premium Flowers Categories", currentPremiumFlowers, (list) => updateFC({ premiumFlowersCategories: list }))}

        {activeSubTab === "pairings" && renderCategoryListEditor("Luxury Pairings", currentPairings, (list) => updateFC({ luxuryPairings: list }))}

        {activeSubTab === "occasion" && renderCategoryListEditor("By Occasion Categories", currentByOccasion, (list) => updateFC({ byOccasionCategories: list }))}

        {activeSubTab === "banners" && (
          <div className="space-y-6 max-w-2xl">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-black uppercase text-slate-800">1. Luxury Blooms Banner</h4>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Title</label>
                <input
                  type="text"
                  value={fc.luxuryBloomsBannerTitle || "Luxury Blooms - Exquisite by Nature, Perfected by Hand"}
                  onChange={(e) => updateFC({ luxuryBloomsBannerTitle: e.target.value })}
                  className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Image URL</label>
                <input
                  type="text"
                  value={fc.luxuryBloomsBannerImage || "https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=1200&q=80"}
                  onChange={(e) => updateFC({ luxuryBloomsBannerImage: e.target.value })}
                  className="w-full text-xs font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const inputEl = e.target;
                    const file = inputEl.files?.[0];
                    if (file) {
                      handleFileUpload(file, "luxury_banner", (b64) => updateFC({ luxuryBloomsBannerImage: b64 }));
                    }
                    inputEl.value = "";
                  }}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-rose-50 file:text-rose-700"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-black uppercase text-slate-800">2. Plants Promo Banner</h4>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Title</label>
                <input
                  type="text"
                  value={fc.plantsPromoBannerTitle || "Plants that grow love"}
                  onChange={(e) => updateFC({ plantsPromoBannerTitle: e.target.value })}
                  className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Image URL</label>
                <input
                  type="text"
                  value={fc.plantsPromoBannerImage || "https://images.unsplash.com/photo-1466692476877-3dfa6406e409?auto=format&fit=crop&w=1200&q=80"}
                  onChange={(e) => updateFC({ plantsPromoBannerImage: e.target.value })}
                  className="w-full text-xs font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const inputEl = e.target;
                    const file = inputEl.files?.[0];
                    if (file) {
                      handleFileUpload(file, "plants_banner", (b64) => updateFC({ plantsPromoBannerImage: b64 }));
                    }
                    inputEl.value = "";
                  }}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-rose-50 file:text-rose-700"
                />
              </div>
            </div>
          </div>
        )}

        {/* Save Bar */}
        <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
          <p className="text-xs text-slate-500 font-medium">Save all changes to Flowers Curation.</p>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer"
          >
            Save Flowers Curation
          </button>
        </div>
      </div>
    </div>
  );
}

function CurationProductMapper({
  curationType,
  products = [],
  onUpdateProduct,
  onNotify,
}: {
  curationType: "birthday" | "plants";
  products?: Product[];
  onUpdateProduct?: (product: Product) => Promise<void> | void;
  onNotify?: (type: SaveBannerType, text: string) => void;
}) {
  const isBirthday = curationType === "birthday";

  const subCategories = isBirthday
    ? [
        { id: "birthday", label: "🎁 All Birthday Products", mainTag: "birthday" },
        { id: "birthday_cakes", label: "🎂 All Birthday Cakes", mainTag: "birthday_cakes" },
        { id: "birthday_flowers", label: "🌸 All Birthday Flowers", mainTag: "birthday_flowers" },
        { id: "for_him", label: "👨 Gifts For Him", mainTag: "for_him" },
        { id: "for_her", label: "👩 Gifts For Her", mainTag: "for_her" },
        { id: "premium_flowers", label: "🌸 Premium Flowers", mainTag: "premium_flowers" },
        { id: "premium_cakes", label: "🎂 Premium Cakes", mainTag: "premium_cakes" },
        { id: "kids", label: "🧒 Cakes For Kids / 1st Birthday", mainTag: "kids" },
        { id: "digital", label: "💻 Digital Gifts", mainTag: "digital" },
        { id: "hampers", label: "🧺 Hampers & Baskets", mainTag: "hampers" },
        { id: "roses", label: "🌹 Roses", mainTag: "roses" },
        { id: "carnations", label: "💐 Carnations", mainTag: "carnations" },
        { id: "orchids", label: "🌺 Orchids", mainTag: "orchids" },
        { id: "lilies", label: "🪷 Lilies", mainTag: "lilies" },
        { id: "gerberas", label: "🌼 Gerberas", mainTag: "gerberas" },
        { id: "exotic", label: "🌴 Exotic Flowers", mainTag: "exotic" },
        { id: "mixed", label: "💐 Mixed Flowers", mainTag: "mixed" },
        { id: "handbag", label: "👜 Handbags", mainTag: "handbag" },
        { id: "jewellery", label: "💎 Jewellery", mainTag: "jewellery" },
        { id: "accessories", label: "⌚ Accessories", mainTag: "accessories" },
        { id: "home_decor", label: "🏠 Home Decor", mainTag: "home_decor" },
        { id: "cushion", label: "🛋️ Cushions", mainTag: "cushion" },
        { id: "bestsellers", label: "⭐ Bestsellers", mainTag: "bestsellers" },
      ]
    : [
        { id: "plants", label: "🪴 All Plants Products", mainTag: "plants" },
        { id: "indoor", label: "🏠 Indoor Plants", mainTag: "indoor" },
        { id: "lucky_bamboo", label: "🎋 Lucky Bamboo", mainTag: "lucky_bamboo" },
        { id: "air_purifying", label: "🌬️ Air Purifying Plants", mainTag: "air_purifying" },
        { id: "flowering", label: "🌸 Flowering Plants", mainTag: "flowering" },
        { id: "money_plant", label: "💰 Money Plants", mainTag: "money_plant" },
        { id: "bonsai", label: "🌳 Bonsai Trees", mainTag: "bonsai" },
        { id: "succulents", label: "🌵 Succulents & Cacti", mainTag: "succulents" },
        { id: "planters", label: "🏺 Ceramic Pots & Planters", mainTag: "planters" },
        { id: "snake", label: "🐍 Snake Plant", mainTag: "snake" },
        { id: "jade", label: "🍃 Jade Plant", mainTag: "jade" },
        { id: "peace_lily", label: "🪷 Peace Lily", mainTag: "peace_lily" },
        { id: "syngonium", label: "🌿 Syngonium", mainTag: "syngonium" },
        { id: "aloe", label: "🩺 Aloe Vera", mainTag: "aloe" },
        { id: "ferns", label: "🪴 Boston Fern", mainTag: "ferns" },
        { id: "desk", label: "🏢 Desk & Office Plants", mainTag: "desk" },
        { id: "balcony", label: "☀️ Balcony & Sun Plants", mainTag: "balcony" },
        { id: "bedroom", label: "🛏️ Bedroom Sleep Plants", mainTag: "bedroom" },
      ];

  const [selectedCatId, setSelectedCatId] = useState<string>(subCategories[0].id);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [onlyTaggedFilter, setOnlyTaggedFilter] = useState<boolean>(false);

  const activeSubCat = subCategories.find((c) => c.id === selectedCatId) || subCategories[0];

  const isProductTagged = (p: Product, tag: string) => {
    if (p.category === tag) return true;
    if (p.categories && p.categories.includes(tag)) return true;
    if (
      tag === "birthday_cakes" &&
      hasExactCategoryTag(p, "birthday") &&
      isCakeProduct(p) &&
      p.category !== "flowers" &&
      p.category !== "combos" &&
      p.category !== "accessories"
    ) {
      return true;
    }
    if (
      tag === "birthday_flowers" &&
      hasExactCategoryTag(p, "birthday") &&
      hasExactCategoryTag(p, "flowers")
    ) {
      return true;
    }
    if (tag === "for_him" && (p.category === "him" || p.categories?.includes("him") || p.categories?.includes("men"))) return true;
    if (tag === "for_her" && (p.category === "her" || p.categories?.includes("her") || p.categories?.includes("women"))) return true;
    if (tag === "kids" && (p.category === "1st_birthday" || p.categories?.includes("1st_birthday") || p.categories?.includes("kids_cakes"))) return true;
    if (tag === "digital" && (p.category === "digital_gifts" || p.categories?.includes("digital_gifts"))) return true;
    return false;
  };

  const handleToggleTag = async (prod: Product) => {
    if (!onUpdateProduct) return;
    const tag = activeSubCat.mainTag;
    const baseTag = isBirthday ? "birthday" : "plants";
    
    let cats = prod.categories ? [...prod.categories] : [];
    const currentlyTagged = isProductTagged(prod, tag);

    if (currentlyTagged) {
      cats = cats.filter(
        (c) =>
          c !== tag &&
          c !== activeSubCat.id &&
          !(tag === "for_him" && (c === "him" || c === "men")) &&
          !(tag === "for_her" && (c === "her" || c === "women")) &&
          !(tag === "kids" && (c === "1st_birthday" || c === "kids_cakes")) &&
          !(tag === "digital" && c === "digital_gifts")
      );
    } else {
      if (!cats.includes(tag)) cats.push(tag);
      if (!cats.includes(baseTag)) cats.push(baseTag);
    }

    onNotify?.("saving", `Updating "${prod.name}" tags in Firebase...`);
    try {
      await onUpdateProduct({ ...prod, categories: cats });
      onNotify?.(
        "success",
        currentlyTagged
          ? `Removed "${prod.name}" from ${activeSubCat.label}.`
          : `Tagged "${prod.name}" under ${activeSubCat.label} & saved!`,
      );
    } catch (err: any) {
      onNotify?.("error", err?.message || `Failed to save tags for "${prod.name}".`);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (!p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) {
        return false;
      }
    }

    if (onlyTaggedFilter) {
      return isProductTagged(p, activeSubCat.mainTag);
    }

    return true;
  });

  return (
    <div className="space-y-6 text-left">
      {/* Target Category Selector Bar */}
      <div className={`p-4.5 rounded-2xl border ${isBirthday ? 'bg-amber-50/80 border-amber-200' : 'bg-emerald-50/80 border-emerald-200'} space-y-3`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${isBirthday ? 'bg-amber-500 text-slate-950' : 'bg-emerald-600 text-white'}`}>
              Sub-Category Mapper
            </span>
            <h3 className="text-sm font-black text-slate-900 mt-1">
              Select Specific Section / Sub-Category to Tag Products
            </h3>
            <p className="text-xs text-slate-600 font-medium">
              Pick a category below, then click <strong>"+ Tag"</strong> or <strong>"✓ Tagged"</strong> to explicitly assign products to that category!
            </p>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            <span className="text-xs font-extrabold text-slate-700 bg-white/80 px-3 py-1 rounded-xl border border-slate-200">
              Tagged: <strong>{products.filter((p) => isProductTagged(p, activeSubCat.mainTag)).length}</strong> / {products.length} Products
            </span>
          </div>
        </div>

        {/* Sub-Category Pills */}
        <div className="flex flex-wrap gap-1.5 pt-1 max-h-48 overflow-y-auto scrollbar-thin p-0.5">
          {subCategories.map((sc) => {
            const count = products.filter((p) => isProductTagged(p, sc.mainTag)).length;
            const isSelected = selectedCatId === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setSelectedCatId(sc.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? isBirthday
                      ? "bg-amber-500 text-slate-950 border-amber-600 shadow-xs"
                      : "bg-emerald-600 text-white border-emerald-700 shadow-xs"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <span>{sc.label}</span>
                <span className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-mono ${isSelected ? 'bg-black/20 text-current font-black' : 'bg-slate-100 text-slate-600'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls Bar: Search & Filter Toggle */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="w-full sm:w-80 relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search products for "${activeSubCat.label}"...`}
            className="w-full text-xs p-2.5 pl-8 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => setOnlyTaggedFilter(!onlyTaggedFilter)}
            className={`px-3.5 py-2 text-xs font-black rounded-xl border transition-all cursor-pointer ${
              onlyTaggedFilter
                ? isBirthday
                  ? "bg-amber-100 text-amber-900 border-amber-300"
                  : "bg-emerald-100 text-emerald-900 border-emerald-300"
                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
            }`}
          >
            {onlyTaggedFilter ? "Showing Only Tagged" : "Show All Products"}
          </button>
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[480px] overflow-y-auto p-1 scrollbar-thin">
        {filteredProducts.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 text-xs font-bold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            No products found matching filters.
          </div>
        ) : (
          filteredProducts.map((prod) => {
            const isTagged = isProductTagged(prod, activeSubCat.mainTag);
            return (
              <div
                key={prod.id}
                className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                  isTagged
                    ? isBirthday
                      ? "bg-amber-50/90 border-amber-300 shadow-2xs"
                      : "bg-emerald-50/90 border-emerald-300 shadow-2xs"
                    : "bg-slate-50/80 border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <img
                    src={prod.image}
                    alt={prod.name}
                    className="w-11 h-11 object-cover rounded-xl shrink-0 border border-slate-200"
                  />
                  <div className="truncate">
                    <span className="text-xs font-black text-slate-900 truncate block">
                      {prod.name}
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[10px] font-black text-slate-700">₹{prod.price}</span>
                      <span className="text-[9px] text-slate-400">• {prod.category}</span>
                    </div>
                    {/* Tags preview */}
                    {prod.categories && prod.categories.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1 max-w-[170px] overflow-hidden">
                        {prod.categories.slice(0, 3).map((tag, idx) => (
                          <span
                            key={tag + idx}
                            className="text-[8px] font-extrabold px-1.5 py-0.2 rounded bg-slate-200/80 text-slate-700 uppercase"
                          >
                            {tag}
                          </span>
                        ))}
                        {prod.categories.length > 3 && (
                          <span className="text-[8px] text-slate-400 font-bold">+{prod.categories.length - 3}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleTag(prod)}
                  className={`px-3 py-1.5 text-[10px] font-black uppercase rounded-xl border transition-all shrink-0 ml-2 cursor-pointer ${
                    isTagged
                      ? isBirthday
                        ? "bg-amber-500 hover:bg-amber-600 text-slate-950 border-amber-600 shadow-xs"
                        : "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-xs"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {isTagged ? `✓ Tagged` : `+ Tag`}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function BirthdayCurationTab({
  localConfig,
  setLocalConfig,
  onUpdateStoreConfig,
  onNotify,
  products,
  onUpdateProduct,
}: {
  localConfig: StoreConfig | null;
  setLocalConfig: (config: StoreConfig) => void;
  onUpdateStoreConfig?: (config: StoreConfig) => Promise<void> | void;
  onNotify?: (type: SaveBannerType, text: string) => void;
  products?: Product[];
  onUpdateProduct?: (product: Product) => Promise<void> | void;
}) {
  const bc = localConfig?.birthdayCuration || {};
  const [activeSubTab, setActiveSubTab] = useState<
    "hero" | "quick" | "her_him" | "premium" | "flowers_type" | "kids_digital" | "explore" | "products"
  >("hero");

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const updateBC = (updated: Partial<BirthdayCurationConfig>): StoreConfig | null => {
    if (!localConfig) return null;
    const newBC = { ...localConfig.birthdayCuration, ...updated };
    const nextConfig: StoreConfig = { ...localConfig, birthdayCuration: newBC };
    setLocalConfig(nextConfig);
    return nextConfig;
  };

  const handleSave = async () => {
    if (!localConfig) return;
    if (onUpdateStoreConfig) {
      await onUpdateStoreConfig(localConfig);
    }
  };

  const handleFileUpload = async (
    file: File,
    key: string,
    buildNextConfig: (base64: string) => StoreConfig | null
  ) => {
    try {
      setUploadingKey(key);
      const base64 = cleanImageUrl(await compressImageFile(file, 800, 0.6));
      const nextConfig = buildNextConfig(base64);
      if (nextConfig && onUpdateStoreConfig) {
        await onUpdateStoreConfig(nextConfig);
      }
    } catch (err) {
      console.error("Birthday image upload failed:", err);
      onNotify?.("error", "Image upload failed. Try a smaller JPG/PNG photo.");
    } finally {
      setUploadingKey(null);
    }
  };

  const defaultQuickCategories: StoreConfigItem[] = [
    { id: "cakes", name: "Cakes", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80" },
    { id: "flowers", name: "Flowers", image: "https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=400&q=80" },
    { id: "personalized", name: "Personalized...", image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=400&q=80" },
    { id: "1st_birthday", name: "1st Birthday ...", image: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=400&q=80" },
    { id: "hampers", name: "Hampers", image: "https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=400&q=80" },
    { id: "gift_basket", name: "Gift Basket", image: "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=400&q=80" },
    { id: "plants", name: "Plants", image: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80" },
    { id: "bestsellers", name: "Bestsellers", image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80" },
  ];

  const defaultPremium: StoreConfigItem[] = [
    { id: "premium_flowers", name: "Premium Flowers", image: "https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=400&q=80" },
    { id: "premium_cakes", name: "Premium Cakes", image: "https://images.unsplash.com/photo-1535141192574-5d4897c13136?auto=format&fit=crop&w=400&q=80" },
  ];

  const defaultFlowersByType: StoreConfigItem[] = [
    { id: "roses", name: "Roses", image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=400&q=80" },
    { id: "carnations", name: "Carnations", image: "https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=400&q=80" },
    { id: "exotic", name: "Exotic Flowers", image: "https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=400&q=80" },
    { id: "mixed", name: "Mixed Flowers", image: "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=400&q=80" },
    { id: "orchids", name: "Orchids", image: "https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=400&q=80" },
    { id: "gerberas", name: "Gerberas", image: "https://images.unsplash.com/photo-1508784411316-02b8cd4d3a3a?auto=format&fit=crop&w=400&q=80" },
    { id: "lilies", name: "Lilies", image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=400&q=80" },
    { id: "bestsellers_flowers", name: "Bestsellers", image: "https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=400&q=80" },
  ];

  const defaultExploreGifts: StoreConfigItem[] = [
    { id: "gift_basket", name: "Gift Basket", image: "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=400&q=80" },
    { id: "handbag", name: "Handbag", image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=400&q=80" },
    { id: "accessories", name: "Accessories", image: "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=400&q=80" },
    { id: "jewellery", name: "Jewellery", image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80" },
    { id: "home_decor", name: "Home Decor", image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=400&q=80" },
    { id: "cushion", name: "Cushion", image: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80" },
  ];

  const currentQuick = bc.quickCategories?.length ? bc.quickCategories : defaultQuickCategories;
  const currentPremium = bc.premiumCategories?.length ? bc.premiumCategories : defaultPremium;
  const currentFlowersByType = bc.flowersByTypeCategories?.length ? bc.flowersByTypeCategories : defaultFlowersByType;
  const currentExplore = bc.exploreGiftsCategories?.length ? bc.exploreGiftsCategories : defaultExploreGifts;

  const renderCategoryListEditor = (
    title: string,
    list: StoreConfigItem[],
    onUpdateList: (newList: StoreConfigItem[]) => void
  ) => {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black uppercase text-slate-800">{title} ({list.length} Items)</h4>
          <button
            type="button"
            onClick={() => {
              const newItem: StoreConfigItem = {
                id: `item_${Date.now()}`,
                name: "New Item",
                image: "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=400&q=80",
              };
              onUpdateList([...list, newItem]);
            }}
            className="px-3 py-1.5 bg-amber-50 text-amber-800 font-extrabold text-[10px] rounded-xl hover:bg-amber-100 uppercase"
          >
            + Add New
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((item, idx) => (
            <div key={item.id + idx} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-3 relative">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                <div className="flex items-center gap-2">
                  <img src={item.image} alt={item.name} className="w-10 h-10 object-cover rounded-lg border border-slate-200" />
                  <span className="font-extrabold text-xs text-slate-800">{item.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = list.filter((_, i) => i !== idx);
                    onUpdateList(next);
                  }}
                  className="text-red-500 hover:text-red-700 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="text-[9.5px] font-bold text-slate-500 uppercase block mb-0.5">Title Name</label>
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = { ...next[idx], name: e.target.value };
                    onUpdateList(next);
                  }}
                  className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="text-[9.5px] font-bold text-slate-500 uppercase block mb-0.5">Target Filter / Category ID</label>
                <input
                  type="text"
                  value={item.id}
                  placeholder="e.g. cakes, flowers, hampers, her, him..."
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = { ...next[idx], id: e.target.value };
                    onUpdateList(next);
                  }}
                  className="w-full text-xs font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
                {(item.id === "flowers" || item.id === "birthday_flowers") && (
                  <p className="text-[9.5px] font-bold text-emerald-700 mt-1">
                    Opens <strong>All Birthday Flowers</strong> (<code>birthday_flowers</code>). Select flowers below!
                  </p>
                )}
                {(item.id === "cakes" || item.id === "birthday_cakes") && (
                  <p className="text-[9.5px] font-bold text-amber-700 mt-1">
                    Opens <strong>All Birthday Cakes</strong> (<code>birthday_cakes</code>). Select cakes below!
                  </p>
                )}
              </div>

              <div>
                <label className="text-[9.5px] font-bold text-slate-500 uppercase block mb-0.5">Image URL</label>
                <input
                  type="text"
                  value={item.image}
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = { ...next[idx], image: e.target.value };
                    onUpdateList(next);
                  }}
                  className="w-full text-[10px] font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="text-[9px] font-bold text-amber-800 uppercase block mb-0.5">Or Upload from Device</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const inputEl = e.target;
                    const file = inputEl.files?.[0];
                    if (file && localConfig) {
                      handleFileUpload(file, `bc_list_${idx}`, (b64) => {
                        const next = [...list];
                        next[idx] = { ...next[idx], image: b64 };
                        onUpdateList(next);
                        const updatedBC = { ...localConfig.birthdayCuration };
                        if (activeSubTab === "quick") updatedBC.quickCategories = next;
                        else if (activeSubTab === "premium") updatedBC.premiumCategories = next;
                        else if (activeSubTab === "flowers_type") updatedBC.flowersByTypeCategories = next;
                        else if (activeSubTab === "explore") updatedBC.exploreGiftsCategories = next;
                        return { ...localConfig, birthdayCuration: updatedBC };
                      });
                    }
                    inputEl.value = "";
                  }}
                  className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-black file:bg-amber-50 file:text-amber-800"
                />
              </div>

              {products && products.length > 0 && (
                <AdminVisualProductPicker
                  products={products}
                  selectedIds={item.productIds || []}
                  title={
                    item.id === "flowers" || item.id === "birthday_flowers"
                      ? "Birthday Flowers (All Birthday Flowers)"
                      : item.id === "cakes" || item.id === "birthday_cakes"
                      ? "Birthday Cakes (All Birthday Cakes)"
                      : item.name
                  }
                  cakeOnlyDefault={
                    item.id === "cakes" ||
                    item.id === "birthday_cakes" ||
                    item.id === "premium_cakes"
                  }
                  onToggle={(prodId) => {
                    const currentIds = item.productIds || [];
                    const exists = currentIds.includes(prodId);
                    const nextIds = exists
                      ? currentIds.filter((id) => id !== prodId)
                      : [...currentIds, prodId];
                    const next = [...list];
                    next[idx] = { ...next[idx], productIds: nextIds };
                    onUpdateList(next);
                  }}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-left mb-8">
      {/* Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-lg">
        <span className="text-[10px] bg-amber-500 text-slate-950 font-black px-2.5 py-1 rounded-full uppercase tracking-widest inline-block mb-2">
          BIRTHDAY LANDING CURATION
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-white">
          Manage Birthday Page Layout & Images
        </h2>
        <p className="text-xs text-slate-300 font-medium mt-1">
          Edit Hero Banner, Quick Categories, Gifts For Her/Him, Premium Categories, Flowers By Type, Kids & Digital Gifts, and Explore More Gifts.
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "hero", label: "Hero Banner" },
          { id: "quick", label: "Quick Categories" },
          { id: "her_him", label: "Gifts For Her & Him" },
          { id: "premium", label: "Premium Categories" },
          { id: "flowers_type", label: "Flowers By Type" },
          { id: "kids_digital", label: "Kids & Digital Gifts" },
          { id: "explore", label: "Explore More Gifts" },
          { id: "products", label: "Product Mapping" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id as any)}
            className={`px-3.5 py-2 text-xs font-black rounded-xl uppercase transition-all ${
              activeSubTab === tab.id
                ? "bg-amber-500 text-slate-950 shadow-md"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SUB-TAB CONTENTS */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
        {activeSubTab === "hero" && (
          <div className="space-y-4 max-w-2xl">
            <h3 className="text-xs font-black uppercase text-slate-800">Main Birthday Hero Banner</h3>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Banner Title</label>
              <input
                type="text"
                value={bc.heroBannerTitle || "Birthday Gifts"}
                onChange={(e) => updateBC({ heroBannerTitle: e.target.value })}
                className="w-full text-xs font-bold p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Banner Subtitle</label>
              <input
                type="text"
                value={bc.heroBannerSubtitle || "For Your Loved Ones"}
                onChange={(e) => updateBC({ heroBannerSubtitle: e.target.value })}
                className="w-full text-xs font-bold p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Banner Image URL</label>
              <input
                type="text"
                value={bc.heroBannerImage || "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1200&q=80"}
                onChange={(e) => updateBC({ heroBannerImage: e.target.value })}
                className="w-full text-xs font-mono p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[9.5px] font-bold text-amber-800 uppercase block mb-1">Or Upload Hero Image from Device</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const inputEl = e.target;
                  const file = inputEl.files?.[0];
                  if (file) handleFileUpload(file, "hero_birthday", (b64) => updateBC({ heroBannerImage: b64 }));
                  inputEl.value = "";
                }}
                className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-amber-50 file:text-amber-800"
              />
            </div>
          </div>
        )}

        {activeSubTab === "quick" && renderCategoryListEditor("Quick Categories Grid", currentQuick, (list) => updateBC({ quickCategories: list }))}

        {activeSubTab === "her_him" && (
          <div className="space-y-6 max-w-2xl">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-black uppercase text-slate-800">1. Gifts For Her Banner</h4>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Title</label>
                <input
                  type="text"
                  value={bc.giftsForHerBannerTitle || "Gifts For Her"}
                  onChange={(e) => updateBC({ giftsForHerBannerTitle: e.target.value })}
                  className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Image URL</label>
                <input
                  type="text"
                  value={bc.giftsForHerBannerImage || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80"}
                  onChange={(e) => updateBC({ giftsForHerBannerImage: e.target.value })}
                  className="w-full text-xs font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const inputEl = e.target;
                    const file = inputEl.files?.[0];
                    if (file) handleFileUpload(file, "her_banner", (b64) => updateBC({ giftsForHerBannerImage: b64 }));
                    inputEl.value = "";
                  }}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-amber-50 file:text-amber-800"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-black uppercase text-slate-800">2. Gifts For Him Banner</h4>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Title</label>
                <input
                  type="text"
                  value={bc.giftsForHimBannerTitle || "Gifts For Him"}
                  onChange={(e) => updateBC({ giftsForHimBannerTitle: e.target.value })}
                  className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Image URL</label>
                <input
                  type="text"
                  value={bc.giftsForHimBannerImage || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1200&q=80"}
                  onChange={(e) => updateBC({ giftsForHimBannerImage: e.target.value })}
                  className="w-full text-xs font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const inputEl = e.target;
                    const file = inputEl.files?.[0];
                    if (file) handleFileUpload(file, "him_banner", (b64) => updateBC({ giftsForHimBannerImage: b64 }));
                    inputEl.value = "";
                  }}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-amber-50 file:text-amber-800"
                />
              </div>
            </div>
          </div>
        )}

        {activeSubTab === "premium" && renderCategoryListEditor("Premium Categories Grid", currentPremium, (list) => updateBC({ premiumCategories: list }))}

        {activeSubTab === "flowers_type" && renderCategoryListEditor("Flowers By Type Grid", currentFlowersByType, (list) => updateBC({ flowersByTypeCategories: list }))}

        {activeSubTab === "kids_digital" && (
          <div className="space-y-6 max-w-2xl">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-black uppercase text-slate-800">1. Cakes For Kids Banner</h4>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Title</label>
                <input
                  type="text"
                  value={bc.kidsCakesBannerTitle || "Cakes For Kids"}
                  onChange={(e) => updateBC({ kidsCakesBannerTitle: e.target.value })}
                  className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Image URL</label>
                <input
                  type="text"
                  value={bc.kidsCakesBannerImage || "https://images.unsplash.com/photo-1535141192574-5d4897c13136?auto=format&fit=crop&w=1200&q=80"}
                  onChange={(e) => updateBC({ kidsCakesBannerImage: e.target.value })}
                  className="w-full text-xs font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const inputEl = e.target;
                    const file = inputEl.files?.[0];
                    if (file) handleFileUpload(file, "kids_banner", (b64) => updateBC({ kidsCakesBannerImage: b64 }));
                    inputEl.value = "";
                  }}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-amber-50 file:text-amber-800"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-black uppercase text-slate-800">2. Digital Gifts Banner</h4>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Title</label>
                <input
                  type="text"
                  value={bc.digitalGiftsBannerTitle || "Digital Gifts"}
                  onChange={(e) => updateBC({ digitalGiftsBannerTitle: e.target.value })}
                  className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Image URL</label>
                <input
                  type="text"
                  value={bc.digitalGiftsBannerImage || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80"}
                  onChange={(e) => updateBC({ digitalGiftsBannerImage: e.target.value })}
                  className="w-full text-xs font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const inputEl = e.target;
                    const file = inputEl.files?.[0];
                    if (file) handleFileUpload(file, "digital_banner", (b64) => updateBC({ digitalGiftsBannerImage: b64 }));
                    inputEl.value = "";
                  }}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-amber-50 file:text-amber-800"
                />
              </div>
            </div>
          </div>
        )}

        {activeSubTab === "explore" && renderCategoryListEditor("Explore More Gifts Grid", currentExplore, (list) => updateBC({ exploreGiftsCategories: list }))}

        {activeSubTab === "products" && (
          <CurationProductMapper
            curationType="birthday"
            products={products}
            onUpdateProduct={onUpdateProduct}
            onNotify={onNotify}
          />
        )}

        {/* Save Bar */}
        <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
          <p className="text-xs text-slate-500 font-medium">Save all changes to Birthday Curation.</p>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer"
          >
            Save Birthday Curation
          </button>
        </div>
      </div>
    </div>
  );
}

function PlantCurationTab({
  localConfig,
  setLocalConfig,
  onUpdateStoreConfig,
  onNotify,
  products,
  onUpdateProduct,
}: {
  localConfig: StoreConfig | null;
  setLocalConfig: (config: StoreConfig) => void;
  onUpdateStoreConfig?: (config: StoreConfig) => Promise<void> | void;
  onNotify?: (type: SaveBannerType, text: string) => void;
  products?: Product[];
  onUpdateProduct?: (product: Product) => Promise<void> | void;
}) {
  const [activeSubTab, setActiveSubTab] = useState<
    "hero" | "quick" | "feature_banners" | "plant_types" | "locations" | "planters" | "products"
  >("hero");

  const pc = localConfig?.plantCuration || {};

  const updatePC = (patch: Partial<PlantCurationConfig>): StoreConfig | null => {
    if (!localConfig) return null;
    const nextConfig: StoreConfig = {
      ...localConfig,
      plantCuration: {
        ...localConfig.plantCuration,
        ...patch,
      },
    };
    setLocalConfig(nextConfig);
    return nextConfig;
  };

  const handleSave = async () => {
    if (!localConfig) return;
    if (onUpdateStoreConfig) {
      await onUpdateStoreConfig(localConfig);
    }
  };

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const handleFileUpload = async (
    file: File,
    key: string,
    buildNextConfig: (b64: string) => StoreConfig | null
  ) => {
    try {
      setUploadingKey(key);
      const compressed = cleanImageUrl(await compressImageFile(file, 800, 0.65));
      const nextConfig = buildNextConfig(compressed);
      if (nextConfig && onUpdateStoreConfig) {
        await onUpdateStoreConfig(nextConfig);
      }
    } catch (err) {
      console.error("Image upload failed", err);
      onNotify?.("error", "Failed to process image. Please try another image.");
    } finally {
      setUploadingKey(null);
    }
  };

  const defaultQuick: StoreConfigItem[] = [
    { id: "indoor", name: "Indoor Plants", image: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80" },
    { id: "lucky_bamboo", name: "Lucky Bamboo", image: "https://images.unsplash.com/photo-1512428559087-560fa5ceab42?auto=format&fit=crop&w=400&q=80" },
    { id: "air_purifying", name: "Air Purifying", image: "https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=400&q=80" },
    { id: "flowering", name: "Flowering Plants", image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=400&q=80" },
    { id: "money_plant", name: "Money Plants", image: "https://images.unsplash.com/photo-1520412099551-62b6bafeb5bb?auto=format&fit=crop&w=400&q=80" },
    { id: "bonsai", name: "Bonsai Trees", image: "https://images.unsplash.com/photo-1512428559087-560fa5ceab42?auto=format&fit=crop&w=400&q=80" },
    { id: "succulents", name: "Succulents & Cacti", image: "https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?auto=format&fit=crop&w=400&q=80" },
    { id: "planters", name: "Ceramic Planters", image: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80" },
  ];

  const currentQuick = pc.quickCategories && pc.quickCategories.length > 0 ? pc.quickCategories : defaultQuick;

  const defaultTypes: StoreConfigItem[] = [
    { id: "snake", name: "Snake Plant", image: "https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=400&q=80" },
    { id: "jade", name: "Jade Plant", image: "https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?auto=format&fit=crop&w=400&q=80" },
    { id: "peace_lily", name: "Peace Lily", image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=400&q=80" },
    { id: "money", name: "Money Plant", image: "https://images.unsplash.com/photo-1520412099551-62b6bafeb5bb?auto=format&fit=crop&w=400&q=80" },
    { id: "syngonium", name: "Syngonium", image: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80" },
    { id: "aloe", name: "Aloe Vera", image: "https://images.unsplash.com/photo-1596547609652-9cf5d8d76921?auto=format&fit=crop&w=400&q=80" },
    { id: "ferns", name: "Boston Fern", image: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=400&q=80" },
    { id: "bamboo", name: "Lucky Bamboo", image: "https://images.unsplash.com/photo-1512428559087-560fa5ceab42?auto=format&fit=crop&w=400&q=80" },
  ];

  const currentTypes = pc.plantsByTypeCategories && pc.plantsByTypeCategories.length > 0 ? pc.plantsByTypeCategories : defaultTypes;

  const defaultLocations: StoreConfigItem[] = [
    { id: "indoor_loc", name: "Indoor Living", image: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80" },
    { id: "desk", name: "Desk & Office", image: "https://images.unsplash.com/photo-1520412099551-62b6bafeb5bb?auto=format&fit=crop&w=400&q=80" },
    { id: "balcony", name: "Balcony & Sun", image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=400&q=80" },
    { id: "bedroom", name: "Bedroom Sleep", image: "https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=400&q=80" },
  ];

  const currentLocations = pc.plantsByLocationCategories && pc.plantsByLocationCategories.length > 0 ? pc.plantsByLocationCategories : defaultLocations;

  const defaultPlanters: StoreConfigItem[] = [
    { id: "ceramic", name: "Ceramic Pots", image: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80" },
    { id: "metal", name: "Metal Stands", image: "https://images.unsplash.com/photo-1520412099551-62b6bafeb5bb?auto=format&fit=crop&w=400&q=80" },
    { id: "self_watering", name: "Self-Watering", image: "https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=400&q=80" },
    { id: "hanging", name: "Hanging Pots", image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=400&q=80" },
    { id: "fertilizer", name: "Plant Care", image: "https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?auto=format&fit=crop&w=400&q=80" },
    { id: "plant_hampers", name: "Plant Combos", image: "https://images.unsplash.com/photo-1512428559087-560fa5ceab42?auto=format&fit=crop&w=400&q=80" },
  ];

  const currentPlanters = pc.explorePlantersCategories && pc.explorePlantersCategories.length > 0 ? pc.explorePlantersCategories : defaultPlanters;

  const renderCategoryListEditor = (
    title: string,
    list: StoreConfigItem[],
    onUpdateList: (newList: StoreConfigItem[]) => void
  ) => {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <h3 className="text-xs font-black uppercase text-slate-800">{title}</h3>
          <button
            type="button"
            onClick={() => {
              const newItem: StoreConfigItem = {
                id: `plant_item_${Date.now()}`,
                name: "New Category",
                image: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80",
              };
              onUpdateList([...list, newItem]);
            }}
            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] uppercase rounded-lg shadow-xs"
          >
            + Add Item
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((item, idx) => (
            <div key={item.id || idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 relative">
              <button
                type="button"
                onClick={() => {
                  const next = list.filter((_, i) => i !== idx);
                  onUpdateList(next);
                }}
                className="absolute top-2 right-2 text-red-500 hover:text-red-700 font-black text-xs p-1"
                title="Delete Item"
              >
                ✕
              </button>

              <div className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 mx-auto bg-white">
                <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
              </div>

              <div>
                <label className="text-[9px] font-bold uppercase text-slate-400 block">Name</label>
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = { ...next[idx], name: e.target.value };
                    onUpdateList(next);
                  }}
                  className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="text-[9px] font-bold uppercase text-slate-400 block">Image URL</label>
                <input
                  type="text"
                  value={item.image}
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = { ...next[idx], image: e.target.value };
                    onUpdateList(next);
                  }}
                  className="w-full text-[10px] font-mono p-1.5 bg-white border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const inputEl = e.target;
                    const file = inputEl.files?.[0];
                    if (file && localConfig) {
                      handleFileUpload(file, `plant_list_${idx}`, (b64) => {
                        const next = [...list];
                        next[idx] = { ...next[idx], image: b64 };
                        onUpdateList(next);
                        const updatedPC = { ...localConfig.plantCuration };
                        if (activeSubTab === "quick") updatedPC.quickCategories = next;
                        else if (activeSubTab === "plant_types") updatedPC.plantsByTypeCategories = next;
                        else if (activeSubTab === "locations") updatedPC.plantsByLocationCategories = next;
                        else if (activeSubTab === "planters") updatedPC.explorePlantersCategories = next;
                        return { ...localConfig, plantCuration: updatedPC };
                      });
                    }
                    inputEl.value = "";
                  }}
                  className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-black file:bg-emerald-50 file:text-emerald-800"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-left mb-8">
      {/* Header */}
      <div className="bg-emerald-950 text-white rounded-3xl p-6 shadow-lg">
        <span className="text-[10px] bg-emerald-500 text-emerald-950 font-black px-2.5 py-1 rounded-full uppercase tracking-widest inline-block mb-2">
          PLANTS LANDING CURATION
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-white">
          Manage Plants Page Layout & Banner Images
        </h2>
        <p className="text-xs text-emerald-200 font-medium mt-1">
          Edit Hero Banner, Quick Categories, Air Purifying & Lucky Banners, Plant Varieties, Location Categories, Planters, and Catalog Mapping.
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "hero", label: "Hero Banner" },
          { id: "quick", label: "Quick Categories" },
          { id: "feature_banners", label: "Promo Banners" },
          { id: "plant_types", label: "Plant Varieties" },
          { id: "locations", label: "By Location" },
          { id: "planters", label: "Pots & Care" },
          { id: "products", label: "Product Mapping" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id as any)}
            className={`px-3.5 py-2 text-xs font-black rounded-xl uppercase transition-all ${
              activeSubTab === tab.id
                ? "bg-emerald-600 text-white shadow-md"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SUB-TAB CONTENTS */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
        {activeSubTab === "hero" && (
          <div className="space-y-4 max-w-2xl">
            <h3 className="text-xs font-black uppercase text-slate-800">Main Plants Hero Banner</h3>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Banner Title</label>
              <input
                type="text"
                value={pc.heroBannerTitle || "Green Plants & Planters"}
                onChange={(e) => updatePC({ heroBannerTitle: e.target.value })}
                className="w-full text-xs font-bold p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Banner Subtitle</label>
              <input
                type="text"
                value={pc.heroBannerSubtitle || "Breathe Fresh & Gift Good Luck"}
                onChange={(e) => updatePC({ heroBannerSubtitle: e.target.value })}
                className="w-full text-xs font-bold p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Banner Image URL</label>
              <input
                type="text"
                value={pc.heroBannerImage || "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=1200&q=80"}
                onChange={(e) => updatePC({ heroBannerImage: e.target.value })}
                className="w-full text-xs font-mono p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[9.5px] font-bold text-emerald-800 uppercase block mb-1">Or Upload Hero Image from Device</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const inputEl = e.target;
                  const file = inputEl.files?.[0];
                  if (file) handleFileUpload(file, "hero_plants", (b64) => updatePC({ heroBannerImage: b64 }));
                  inputEl.value = "";
                }}
                className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-emerald-50 file:text-emerald-800"
              />
            </div>
          </div>
        )}

        {activeSubTab === "quick" && renderCategoryListEditor("Quick Categories Grid", currentQuick, (list) => updatePC({ quickCategories: list }))}

        {activeSubTab === "feature_banners" && (
          <div className="space-y-6 max-w-2xl">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-black uppercase text-slate-800">1. Air Purifying Plants Banner</h4>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Title</label>
                <input
                  type="text"
                  value={pc.airPurifyingBannerTitle || "Air Purifying Plants"}
                  onChange={(e) => updatePC({ airPurifyingBannerTitle: e.target.value })}
                  className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Image URL</label>
                <input
                  type="text"
                  value={pc.airPurifyingBannerImage || "https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=1200&q=80"}
                  onChange={(e) => updatePC({ airPurifyingBannerImage: e.target.value })}
                  className="w-full text-xs font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const inputEl = e.target;
                    const file = inputEl.files?.[0];
                    if (file) handleFileUpload(file, "air_purifying_banner", (b64) => updatePC({ airPurifyingBannerImage: b64 }));
                    inputEl.value = "";
                  }}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-emerald-50 file:text-emerald-800"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-black uppercase text-slate-800">2. Good Luck & Feng Shui Banner</h4>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Title</label>
                <input
                  type="text"
                  value={pc.luckyPlantsBannerTitle || "Good Luck & Feng Shui"}
                  onChange={(e) => updatePC({ luckyPlantsBannerTitle: e.target.value })}
                  className="w-full text-xs font-bold p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Image URL</label>
                <input
                  type="text"
                  value={pc.luckyPlantsBannerImage || "https://images.unsplash.com/photo-1512428559087-560fa5ceab42?auto=format&fit=crop&w=1200&q=80"}
                  onChange={(e) => updatePC({ luckyPlantsBannerImage: e.target.value })}
                  className="w-full text-xs font-mono p-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const inputEl = e.target;
                    const file = inputEl.files?.[0];
                    if (file) handleFileUpload(file, "lucky_banner", (b64) => updatePC({ luckyPlantsBannerImage: b64 }));
                    inputEl.value = "";
                  }}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-emerald-50 file:text-emerald-800"
                />
              </div>
            </div>
          </div>
        )}

        {activeSubTab === "plant_types" && renderCategoryListEditor("Popular Plant Varieties", currentTypes, (list) => updatePC({ plantsByTypeCategories: list }))}

        {activeSubTab === "locations" && renderCategoryListEditor("Plants By Ideal Location", currentLocations, (list) => updatePC({ plantsByLocationCategories: list }))}

        {activeSubTab === "planters" && renderCategoryListEditor("Pots, Planters & Care", currentPlanters, (list) => updatePC({ explorePlantersCategories: list }))}

        {activeSubTab === "products" && (
          <CurationProductMapper
            curationType="plants"
            products={products}
            onUpdateProduct={onUpdateProduct}
            onNotify={onNotify}
          />
        )}

        {/* Save Bar */}
        <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
          <p className="text-xs text-slate-500 font-medium">Save all changes to Plants Curation.</p>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer"
          >
            Save Plants Curation
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminPanel({
  isOpen,
  onClose,
  orders,
  onUpdateOrderStatus,
  onUpdateOrderPaymentStatus,
  onAssignRider,
  onDeleteOrder,
  onClearAllOrders,
  riders = DELIVERY_AGENTS,
  products,
  onAddProduct,
  onDeleteProduct,
  onUpdateProduct,
  onRestoreProducts,
  coupons,
  onAddCoupon,
  onDeleteCoupon,
  onUpdateCoupon,
  firebaseSyncError = null,
  categories,
  onAddCategory,
  onDeleteCategory,
  onUpdateCategory,
  slides = [],
  onUpdateSlide,
  onDeleteSlide,
  galleryItems = [],
  onAddGalleryItem,
  onDeleteGalleryItem,
  storeConfig,
  isStoreConfigLoaded = false,
  onUpdateStoreConfig,
  onDeleteRider,
}: AdminPanelProps) {
  // Security Lock state - 2622 required
  const [passcode, setPasscode] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(() => {
    return sessionStorage.getItem("rocx_admin_unlocked") === "true";
  });
  const [securityError, setSecurityError] = useState("");

  const handleVerifyPasscode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (passcode === "2622") {
      setIsUnlocked(true);
      sessionStorage.setItem("rocx_admin_unlocked", "true");
      setSecurityError("");
    } else {
      setSecurityError("Incorrect administrator passcode. Please try again.");
      setPasscode("");
    }
  };

  const handleKeyPress = (num: string) => {
    if (passcode.length < 4) {
      const nextPass = passcode + num;
      setPasscode(nextPass);
      if (nextPass === "2622") {
        setTimeout(() => {
          setIsUnlocked(true);
          sessionStorage.setItem("rocx_admin_unlocked", "true");
          setSecurityError("");
        }, 150);
      }
    }
  };

  const handleClearPin = () => {
    setPasscode("");
    setSecurityError("");
  };

  // Main navigation tab
  const [activeTab, setActiveTab] = useState<
    | "orders"
    | "catalog"
    | "purchases"
    | "coupons"
    | "categories"
    | "slider"
    | "gallery"
    | "settings"
    | "bestsellers"
    | "riders"
    | "reviews"
    | "sellers"
    | "gifts_curation"
    | "cakes_curation"
    | "flowers_curation"
    | "flower_curation"
    | "taste_pick_curation"
    | "birthday_curation"
    | "plants_curation"
    | "delivery"
  >("orders");

  const [reviewSelectedCategory, setReviewSelectedCategory] =
    useState<string>("default");

  const [sellers, setSellers] = useState<any[]>([]);
  const [sellerSearchPincode, setSellerSearchPincode] = useState("");

  useEffect(() => {
    if (!isOpen || !isUnlocked) return;
    const unsubSellers = subscribeToSellersFromFirestore((data) => {
      setSellers(data);
    });
    return () => unsubSellers();
  }, [isOpen, isUnlocked]);

  // Custom confirm dialog state to bypass iframe window.confirm restriction
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // New Product parameters setup
  const [newProdName, setNewProdName] = useState("");
  const [newProdPrice, setNewProdPrice] = useState("");
  const [newProdOriginalPrice, setNewProdOriginalPrice] = useState("");
  const [newProdRating, setNewProdRating] = useState("5.0");
  const [newProdPhotoUpload, setNewProdPhotoUpload] = useState(false);
  const [newProdNameCustomization, setNewProdNameCustomization] =
    useState(false);
  const [newProdIsPersonalisedBestSeller, setNewProdIsPersonalisedBestSeller] =
    useState(false);
  const [newProdCategory, setNewProdCategory] = useState<CategoryID>("");
  const [newProdCategories, setNewProdCategories] = useState<string[]>([]);
  const [newProdDefaultShape, setNewProdDefaultShape] = useState<string>("");
  const [newProdWeightPrices, setNewProdWeightPrices] = useState<
    Record<string, number>
  >({});
  const [newCustomWeightInput, setNewCustomWeightInput] = useState("");
  const [newProdCustomWeights, setNewProdCustomWeights] = useState<string[]>(
    [],
  );
  const [newProdDescription, setNewProdDescription] = useState("");
  const [newProdAboutProduct, setNewProdAboutProduct] = useState("");
  const [newProdDeliveryCare, setNewProdDeliveryCare] = useState("");
  const [newProdAdminNote, setNewProdAdminNote] = useState("");
  const [newProdDeliveryFee, setNewProdDeliveryFee] = useState("");
  const [newProdTwoHourDelivery, setNewProdTwoHourDelivery] = useState(false);
  const [newProdIsHidden, setNewProdIsHidden] = useState(false);
  const [newProdImgUrl, setNewProdImgUrl] = useState("");
  const [newProdGalleryUrls, setNewProdGalleryUrls] = useState("");
  const [newProdGalleryImages, setNewProdGalleryImages] = useState<string[]>(
    [],
  );
  const [newProdAllowedWeights, setNewProdAllowedWeights] = useState<string[]>(
    [],
  );
  const [newProdAddonIds, setNewProdAddonIds] = useState<string[]>([]);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogVisibilityFilter, setCatalogVisibilityFilter] = useState<
    "all" | "visible" | "hidden"
  >("all");
  const [curationCakesOnly, setCurationCakesOnly] = useState(true);
  const [editCustomWeightInput, setEditCustomWeightInput] = useState("");

  // Order search states and computed list
  const [orderSearch, setOrderSearch] = useState("");
  const [appliedOrderSearch, setAppliedOrderSearch] = useState("");

  // Order status tabs filter & date verification picker
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "all" | "active" | "delivered" | "cancelled"
  >("active");
  const [filterDate, setFilterDate] = useState<string>("");

  // Category creation states
  const [newCatName, setNewCatName] = useState("");
  const [newCatImgUrl, setNewCatImgUrl] = useState("");
  const [newCatId, setNewCatId] = useState("");
  const [newCatOrder, setNewCatOrder] = useState<string>("");
  const [newCatAddonIds, setNewCatAddonIds] = useState<string[]>([]);
  const [newCatShowInGrid, setNewCatShowInGrid] = useState<boolean>(true);

  // Category editing states
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState("");
  const [editingCatImgUrl, setEditingCatImgUrl] = useState("");
  const [editingCatOrder, setEditingCatOrder] = useState<number>(0);
  const [editingCatAddonIds, setEditingCatAddonIds] = useState<string[]>([]);
  const [editingCatShowInGrid, setEditingCatShowInGrid] = useState<boolean>(true);

  // Banner slide editing states
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [editingSlideTitle, setEditingSlideTitle] = useState("");
  const [editingSlideBadge, setEditingSlideBadge] = useState("");
  const [editingSlideSubtitle, setEditingSlideSubtitle] = useState("");
  const [editingSlideImage, setEditingSlideImage] = useState("");
  const [isUploadingSlideImage, setIsUploadingSlideImage] = useState(false);

  // New slide creation states
  const [newSlideTitle, setNewSlideTitle] = useState("");
  const [newSlideBadge, setNewSlideBadge] = useState("");
  const [newSlideSubtitle, setNewSlideSubtitle] = useState("");
  const [newSlideImage, setNewSlideImage] = useState("");
  const [isUploadingNewSlideImage, setIsUploadingNewSlideImage] =
    useState(false);

  // Lookbook Gallery creation states
  const [newGalleryImage, setNewGalleryImage] = useState("");
  const [isUploadingGalleryImage, setIsUploadingGalleryImage] = useState(false);

  // Full product edit state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [localConfig, setRawLocalConfig] = useState<StoreConfig | null>(null);
  const [hasUnsavedConfig, setHasUnsavedConfig] = useState(false);
  const isLocalConfigDirtyRef = React.useRef(false);
  const hasHydratedServerConfigRef = React.useRef(false);
  const bannerTimerRef = React.useRef<number | null>(null);

  const [saveBanner, setSaveBanner] = useState<{
    type: SaveBannerType;
    text: string;
  } | null>(null);

  const notifyAdmin = React.useCallback((type: SaveBannerType, text: string) => {
    if (bannerTimerRef.current) {
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    setSaveBanner({ type, text });
    if (type === "success") {
      bannerTimerRef.current = window.setTimeout(() => {
        setSaveBanner(null);
      }, 4500);
    }
  }, []);

  const setLocalConfig = React.useCallback(
    (
      value:
        | StoreConfig
        | null
        | ((prev: StoreConfig | null) => StoreConfig | null),
    ) => {
      isLocalConfigDirtyRef.current = true;
      setHasUnsavedConfig(true);
      setRawLocalConfig(value);
    },
    [],
  );

  useEffect(() => {
    if (!storeConfig) return;
    if (isStoreConfigLoaded && !hasHydratedServerConfigRef.current) {
      hasHydratedServerConfigRef.current = true;
      isLocalConfigDirtyRef.current = false;
      setHasUnsavedConfig(false);
      setRawLocalConfig(storeConfig);
      return;
    }
    if (!isLocalConfigDirtyRef.current) {
      setRawLocalConfig(storeConfig);
    }
  }, [storeConfig, isStoreConfigLoaded]);

  useEffect(() => {
    if (!isOpen && storeConfig && isStoreConfigLoaded) {
      isLocalConfigDirtyRef.current = false;
      setHasUnsavedConfig(false);
      setRawLocalConfig(storeConfig);
    }
  }, [isOpen, storeConfig, isStoreConfigLoaded]);

  const CATEGORY_TO_SECTION_FLAG: Record<string, keyof StoreConfig> = {
    new_year: "showNewYear",
    rakhi: "showRakhi",
    dewali: "showDewali",
    hand_crafts: "showHandCrafts",
    photo_to_art: "showPhotoToArt",
    valentine_day: "showValentineDay",
    teachers_day: "showTeachersDay",
    mothers_day: "showMothersDay",
    fathers_day: "showFathersDay",
    xmas: "showXmasDay",
    cakes: "showCakesSection",
    flowers: "showFlowersSection",
    gifts: "showGiftsSection",
    plants: "showPlantsSection",
  };

  const SECTION_FLAG_TO_CATEGORY: Record<string, string> = {
    showNewYear: "new_year",
    showRakhi: "rakhi",
    showDewali: "dewali",
    showHandCrafts: "hand_crafts",
    showPhotoToArt: "photo_to_art",
    showValentineDay: "valentine_day",
    showTeachersDay: "teachers_day",
    showMothersDay: "mothers_day",
    showFathersDay: "fathers_day",
    showXmasDay: "xmas",
    showCakesSection: "cakes",
    showFlowersSection: "flowers",
    showGiftsSection: "gifts",
    showPlantsSection: "plants",
  };

  const saveStoreConfigSafely = async (
    configToSave: StoreConfig,
    successText = "Saved permanently to Firebase!",
  ) => {
    if (!onUpdateStoreConfig) return;
    if (!isStoreConfigLoaded) {
      notifyAdmin(
        "error",
        "Still loading saved settings from Firebase — please wait 1-2 seconds and try saving again.",
      );
      return;
    }
    notifyAdmin("saving", "Uploading images & saving settings to Firebase...");
    try {
      await onUpdateStoreConfig(configToSave);
      isLocalConfigDirtyRef.current = false;
      setHasUnsavedConfig(false);
      notifyAdmin("success", successText);
    } catch (err: any) {
      notifyAdmin(
        "error",
        err?.message || "Failed to save settings to Firebase. Please retry.",
      );
    }
  };

  const runAsyncSave = async (
    savingText: string,
    fn: () => Promise<void> | void,
    successText: string,
  ): Promise<boolean> => {
    notifyAdmin("saving", savingText);
    try {
      await fn();
      notifyAdmin("success", successText);
      return true;
    } catch (err: any) {
      notifyAdmin(
        "error",
        err?.message || "Failed to save to Firebase. Please check your connection and try again.",
      );
      return false;
    }
  };

  // Coupon creation states
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponType, setNewCouponType] = useState<"percentage" | "flat">(
    "flat",
  );
  const [newCouponValue, setNewCouponValue] = useState("");
  const [newCouponMinOrder, setNewCouponMinOrder] = useState("");
  const [newCouponDesc, setNewCouponDesc] = useState("");
  const [newCouponShowInCart, setNewCouponShowInCart] = useState(true);

  // Aggregated metric numbers for administrative dashboard
  const metrics = useMemo(() => {
    const totalSales = orders
      .filter((o) => o.status === "Delivered")
      .reduce((acc, order) => acc + order.total, 0);
    const activeOrders = orders.filter(
      (o) =>
        o.status !== "Delivered" &&
        o.status !== "Cancelled Due to InAppropriate Reasons",
    ).length;
    return {
      totalSales,
      activeOrders,
      totalOrders: orders.length,
      itemCount: products.length,
    };
  }, [orders, products]);

  const allPossibleSecondaryCategories = useMemo(() => {
    const defaultSubs = [
      { id: "photo_cake", name: "Photo Cakes (Cake Subcategory)" },
      { id: "bento_cake", name: "Bento Cakes (Cake Subcategory)" },
      { id: "pinata_cake", name: "Pinata Cakes (Cake Subcategory)" },
      { id: "kids_cake", name: "Kids Cakes (Cake Subcategory)" },
      { id: "heart_shape", name: "Heart Shape Cakes (Cake Subcategory)" },
      { id: "birthday_cakes", name: "All Birthday Cakes (Birthday)" },
      { id: "birthday_flowers", name: "All Birthday Flowers (Birthday)" },
      { id: "anniversary_cakes", name: "All Anniversary Cakes (Anniversary)" },
      { id: "anniversary", name: "Anniversary Celebration / Cakes" },
      { id: "birthday_decoration", name: "Birthday Decoration (Decoration)" },
      { id: "anniversary_romantic_decoration", name: "Anniversary Romantic Decoration (Decoration)" },
      { id: "baby_welcome", name: "Baby Welcome (Decoration)" },
      { id: "festive_theme_decoration", name: "Festive and Theme Decoration (Decoration)" },
      { id: "flower_combos", name: "Flower Combos (Combo Subcategory)" },
      { id: "cake_combos", name: "Cake Combos (Combo Subcategory)" },
      {
        id: "chocolate_flower",
        name: "Chocolate & Flower (Combo Subcategory)",
      },
      {
        id: "personalised_combos",
        name: "Personalised Combos (Combo Subcategory)",
      },
      { id: "valentine_day", name: "Valentine's Day Special" },
      { id: "mothers_day", name: "Mother's Day Special" },
      { id: "fathers_day", name: "Father's Day Special" },
      { id: "teachers_day", name: "Teacher's Day Special" },
      { id: "xmas", name: "Christmas Special" },
      { id: "special_chocolate", name: "Special Chocolate (Dewali)" },
      { id: "sweets", name: "Sweets (Dewali)" },
      { id: "dryfruits", name: "Dry Fruits (Dewali)" },
      { id: "diya_candle", name: "Diya & Candles (Dewali)" },
      { id: "rakhi_dryfruits", name: "Rakhi & Dryfruits (Rakhi)" },
      { id: "bhai_vhabi_rakhi", name: "Bhai & Vhabi Rakhi (Rakhi)" },
      { id: "rakhi_sweets", name: "Rakhi With Sweets (Rakhi)" },
      { id: "rakhi_chocolate", name: "Rakhi With Chocolate (Rakhi)" },
      { id: "water_colour", name: "Water Colour (Photo to Art)" },
      { id: "oil_painting", name: "Oil Painting (Photo to Art)" },
      { id: "sketch", name: "Sketch (Photo to Art)" },
      { id: "acrylic", name: "Acrylic (Photo to Art)" },
      { id: "key_ring", name: "Key Ring (Hand Crafts)" },
      { id: "jewellery", name: "Jewellery (Hand Crafts)" },
      { id: "clay_art", name: "Clay Art (Hand Crafts)" },
      { id: "resin_art", name: "Resin Art (Hand Crafts)" },
      { id: "gifts_for_him", name: "Gifts for Him" },
      { id: "gifts_for_her", name: "Gifts for Her" },
      { id: "cakes_for_him", name: "Cakes for Him" },
      { id: "cakes_for_her", name: "Cakes for Her" },
      { id: "cakes_with_flowers", name: "Cakes with Flowers" },
      { id: "flowers_with_cakes", name: "Flowers with Cakes" },
      { id: "flowers_with_chocolates", name: "Flowers with Chocolates" },
    ];

    // Retrieve custom titles from database configuration if present
    const dynamicSubs = (storeConfig?.cakeSubcategories || []).map((sc) => ({
      id: sc.id,
      name: `${sc.name} (Cake Subcategory)`,
    }));
    const currentTastePicks = storeConfig?.tastePickSubcategories?.length ? storeConfig.tastePickSubcategories : [
  { id: "taste_chocolate", name: "Chocolate", tag: "Rich & Dark", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_vanilla", name: "Vanilla", tag: "Classic Delight", image: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_strawberry", name: "Strawberry", tag: "Berry Love", image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_butterscotch", name: "Butterscotch", tag: "Crunchy & Sweet", image: "https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_blackforest", name: "Black Forest", tag: "Cherry & Cream", image: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_redvelvet", name: "Red Velvet", tag: "Lush & Soft", image: "https://images.unsplash.com/photo-1586788224331-947f68671caf?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_pineapple", name: "Pineapple", tag: "Tropical", image: "https://images.unsplash.com/photo-1517593674696-6e3e1572c4ce?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_fruit", name: "Fruit Cake", tag: "Fresh & Healthy", image: "https://images.unsplash.com/photo-1599818815187-578500249870?auto=format&fit=crop&w=400&q=80" }
];
    const tastePickSubs = currentTastePicks.map((sc) => ({
      id: sc.id,
      name: `${sc.name} (Taste Pick)`,
    }));

    const finalSubs = defaultSubs.map((ds) => {
      const match = dynamicSubs.find((ds2) => ds2.id === ds.id);
      return match || ds;
    });

    const combined = [
      ...categories.map((c) => ({ id: c.id, name: c.name })),
      ...finalSubs,
      ...dynamicSubs.filter((ds) => !finalSubs.some((fs) => fs.id === ds.id)),
      ...tastePickSubs,
    ];

    const uniqueMap = new Map();
    combined.forEach((item) => {
      if (!uniqueMap.has(item.id)) {
        uniqueMap.set(item.id, item);
      }
    });

    return Array.from(uniqueMap.values());
  }, [categories, storeConfig]);

  // Helper to check if product is hidden
  const isProductHiddenFlag = (p: Product) =>
    p.isHidden === true ||
    (p as any).hidden === true ||
    (p as any).isVisible === false;

  const catalogVisibilityCounts = useMemo(() => {
    const hidden = products.filter((p) => isProductHiddenFlag(p)).length;
    return {
      all: products.length,
      visible: products.length - hidden,
      hidden,
    };
  }, [products]);

  // Catalog filtered view
  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.toLowerCase();
    return products.filter((p) => {
      const hidden = isProductHiddenFlag(p);
      if (catalogVisibilityFilter === "visible" && hidden) return false;
      if (catalogVisibilityFilter === "hidden" && !hidden) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q)
      );
    });
  }, [products, catalogSearch, catalogVisibilityFilter]);

  // Dynamic accessories selected/modified by the admin loaded directly from stock, including those with no main category
  const liveAccessories = useMemo(() => {
    const list = products.filter(
      (p) => p.category === "accessories" || !p.category || p.category === "",
    );
    return list.length > 0 ? list : ACCESSORY_ADDONS;
  }, [products]);

  // Dynamic personalized best sellers selected by admin (merged with live modifications)
  const personalisedBestSellers = useMemo(() => {
    const resultList = products.filter(
      (p) => p.isPersonalisedBestSeller === true,
    );

    // Sort by sequence orders
    return resultList.sort((a, b) => {
      const orderA = a.personalisedBestSellerOrder ?? 9999;
      const orderB = b.personalisedBestSellerOrder ?? 9999;
      return orderA - orderB;
    });
  }, [products]);

  // Memoized sorted filtered orders where matching search order IDs come FIRST
  const displayedActiveOrders = useMemo(() => {
    let filteredList = orders;

    // 1. Status Filter
    if (orderStatusFilter === "active") {
      filteredList = orders.filter(
        (o) =>
          o.status !== "Delivered" &&
          !o.status.toLowerCase().includes("cancel"),
      );
    } else if (orderStatusFilter === "delivered") {
      filteredList = orders.filter((o) => o.status === "Delivered");
    } else if (orderStatusFilter === "cancelled") {
      filteredList = orders.filter(
        (o) =>
          o.status.toLowerCase().includes("cancel") ||
          o.status === "Cancelled Due to InAppropriate Reasons",
      );
    } // 'all' includes everyone

    // 2. Date Filter (strictly matches the requested delivery date from the customer)
    if (filterDate) {
      filteredList = filteredList.filter((o) => {
        if (!o.deliveryDate) return false;
        if (o.deliveryDate === filterDate) return true;

        const dDate = new Date(o.deliveryDate);
        const fDate = new Date(filterDate);
        if (!isNaN(dDate.getTime()) && !isNaN(fDate.getTime())) {
          return (
            dDate.getFullYear() === fDate.getFullYear() &&
            dDate.getMonth() === fDate.getMonth() &&
            dDate.getDate() === fDate.getDate()
          );
        }
        return false;
      });
    }

    const trimmed = appliedOrderSearch.trim().toLowerCase();
    if (!trimmed) return filteredList;

    const matched = filteredList.filter((o) =>
      o.id.toLowerCase().includes(trimmed),
    );
    const nonMatchedActive = filteredList.filter(
      (o) => !matched.some((m) => m.id === o.id),
    );

    return [...matched, ...nonMatchedActive];
  }, [orders, appliedOrderSearch, orderStatusFilter, filterDate]);

  // Memoized sorted full audit purchases where matching search order IDs come FIRST
  const displayedPurchases = useMemo(() => {
    const trimmed = appliedOrderSearch.trim().toLowerCase();
    if (!trimmed) return orders;

    const matched = orders.filter((o) => o.id.toLowerCase().includes(trimmed));
    const nonMatched = orders.filter(
      (o) => !matched.some((m) => m.id === o.id),
    );

    return [...matched, ...nonMatched];
  }, [orders, appliedOrderSearch]);

  if (!isOpen) return null;

  const handleAddNewProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName || !newProdPrice) {
      notifyAdmin("error", "Provide at least a name and price for the new product.");
      return;
    }

    const priceNum = parseFloat(newProdPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      notifyAdmin("error", "Enter a valid numeric price.");
      return;
    }

    const originalPriceNum = newProdOriginalPrice
      ? parseFloat(newProdOriginalPrice)
      : undefined;

    const generatedId = `custom_cake_${Date.now()}`;
    const isPersonalisedCategory =
      newProdCategory === "personalized_gifts" ||
      newProdCategories.includes("personalized_gifts");
    const hasWeightOptions =
      newProdCategory === "cakes" ||
      newProdCategories.includes("cakes") ||
      newProdCategories.includes("heart_shape") ||
      newProdCategories.includes("birthday_cakes") ||
      newProdCategories.includes("anniversary_cakes");
    const newProduct: Product = {
      id: generatedId,
      name: newProdName,
      price: priceNum,
      originalPrice: isNaN(originalPriceNum as any)
        ? undefined
        : originalPriceNum,
      category: newProdCategory,
      categories: newProdCategories,
      description:
        newProdDescription || "Fresh premium curated item newly introduced.",
      aboutProduct: newProdAboutProduct || undefined,
      deliveryCare: newProdDeliveryCare || undefined,
      adminNote: newProdAdminNote || undefined,
      defaultShape: newProdDefaultShape || undefined,
      deliveryFee: newProdDeliveryFee
        ? parseFloat(newProdDeliveryFee)
        : undefined,
      isTwoHourDelivery: newProdTwoHourDelivery,
      isHidden: newProdIsHidden || undefined,
      image: cleanImageUrl(newProdImgUrl || ""),
      images:
        newProdGalleryUrls || newProdGalleryImages.length > 0
          ? [
              ...(newProdGalleryUrls
                ? newProdGalleryUrls
                    .split(",")
                    .map((s) => cleanImageUrl(s.trim()))
                    .filter(Boolean)
                : []),
              ...newProdGalleryImages,
            ]
          : undefined,
      rating: parseFloat(newProdRating) || 5.0,
      reviewsCount: Math.floor(Math.random() * 20) + 15, // set a random authentic reviews count like other products
      isPersonalisedBestSeller: newProdIsPersonalisedBestSeller,
      features: ["Freshly Baked", "100% Quality Choice"],
      options: {
        hasWeightOptions: hasWeightOptions,
        hasEgglessOption: hasWeightOptions,
        hasMessageOption: true,
        hasPhotoUpload: newProdPhotoUpload || isPersonalisedCategory,
        hasNameCustomization: newProdNameCustomization,
      },
      weightPrices:
        hasWeightOptions && Object.keys(newProdWeightPrices).length > 0
          ? newProdWeightPrices
          : undefined,
      allowedWeights:
        hasWeightOptions && newProdAllowedWeights.length > 0
          ? newProdAllowedWeights
          : undefined,
      addonProductIds: newProdAddonIds.length > 0 ? newProdAddonIds : undefined,
    };

    const ok = await runAsyncSave(
      "Uploading images & saving product to Firebase...",
      () => onAddProduct(newProduct),
      `Product "${newProdName}" saved permanently in Firebase!`,
    );
    if (!ok) return;

    // Reset parameters
    setNewProdName("");
    setNewProdPrice("");
    setNewProdOriginalPrice("");
    setNewProdRating("5.0");
    setNewProdPhotoUpload(false);
    setNewProdNameCustomization(false);
    setNewProdIsPersonalisedBestSeller(false);
    setNewProdCategories([]);
    setNewProdDefaultShape("");
    setNewProdWeightPrices({});
    setNewCustomWeightInput("");
    setNewProdCustomWeights([]);
    setNewProdAllowedWeights([]);
    setNewProdDescription("");
    setNewProdAboutProduct("");
    setNewProdDeliveryCare("");
    setNewProdAdminNote("");
    setNewProdAddonIds([]);
    setNewProdDeliveryFee("");
    setNewProdTwoHourDelivery(false);
    setNewProdIsHidden(false);
    setNewProdImgUrl("");
    setNewProdGalleryUrls("");
    setNewProdGalleryImages([]);
  };

  const handleCreateCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode || !newCouponValue) {
      notifyAdmin("error", "Provide at least a coupon code and discount value.");
      return;
    }
    const valRatio = parseFloat(newCouponValue);
    if (isNaN(valRatio) || valRatio <= 0) {
      notifyAdmin("error", "Valid discount value is required.");
      return;
    }
    const capCode = newCouponCode.trim().toUpperCase();
    const newCoup: Coupon = {
      code: capCode,
      discountType: newCouponType,
      discountValue: valRatio,
      minOrderAmount: newCouponMinOrder
        ? parseFloat(newCouponMinOrder)
        : undefined,
      description: newCouponDesc || undefined,
      isActive: true,
      showInCart: newCouponShowInCart,
    };
    const ok = await runAsyncSave(
      `Saving coupon ${capCode} to Firebase...`,
      () => onAddCoupon(newCoup),
      `Coupon code ${capCode} is now active and saved in Firebase!`,
    );
    if (!ok) return;
    setNewCouponCode("");
    setNewCouponValue("");
    setNewCouponMinOrder("");
    setNewCouponDesc("");
    setNewCouponShowInCart(true);
  };

  const orderStatuses = [
    "Waiting For Approval From Admin",
    "Order Confirmed",
    "Ready To Shift",
    "Out For Delivery Get Delivery Notification Through Whatsapp or Phone Number",
    "Rider is Nearby",
    "Delivered",
    "Cancelled Due to InAppropriate Reasons",
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex flex-col items-center justify-end p-0">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/85 backdrop-blur-md transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Outer wrapper: full height/width on all devices */}
      <div className="bg-white shadow-2xl w-full h-[100dvh] flex flex-col z-10 overflow-hidden">
        {/* SECURE PASSCODE SCREEN (2622 CHECKSTAGE) */}
        {!isUnlocked ? (
          <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 bg-slate-900 text-slate-100 overflow-y-auto">
            <div className="w-full max-w-sm space-y-8 text-center">
              <div className="space-y-3">
                <div className="mx-auto w-16 h-16 bg-pink-600/10 text-pink-500 rounded-full flex items-center justify-center border border-pink-500/20 shadow-md">
                  <Lock className="w-8 h-8 animate-pulse" />
                </div>
                <h2 className="text-xl font-black uppercase tracking-widest text-white">
                  ROCX SECURITY PORTAL
                </h2>
                <p className="text-xs text-slate-400">
                  Please enter the 4-digit administrator passcode to unlock the
                  terminal database.
                </p>
              </div>

              {/* Security error msg */}
              {securityError && (
                <div className="p-3 bg-red-600/15 border border-red-500/30 text-red-400 rounded-xl text-xs font-bold leading-relaxed">
                  {securityError}
                </div>
              )}

              {/* PIN Code Circles Display */}
              <div className="flex justify-center gap-4 py-2">
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className={`w-4 h-4 rounded-full border-2 transition-all duration-100 ${
                      passcode.length > i
                        ? "bg-pink-500 border-pink-400 scale-110 shadow-lg shadow-pink-500/50"
                        : "border-slate-600 bg-slate-800"
                    }`}
                  />
                ))}
              </div>

              {/* Interactive Pin Touchscreen Keypad (Enhanced for Mobile fingers) */}
              <div className="grid grid-cols-3 gap-3 max-w-[280px] mx-auto pt-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleKeyPress(num)}
                    className="h-14 bg-slate-800 hover:bg-slate-700 active:bg-pink-600 active:text-white rounded-2xl font-mono text-xl font-black text-slate-100 transition shadow-sm border border-slate-700/50 flex items-center justify-center cursor-pointer select-none"
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleClearPin}
                  className="h-14 bg-slate-800/50 text-red-400 hover:text-red-300 font-bold rounded-2xl text-xs transition border border-slate-800 flex items-center justify-center cursor-pointer uppercase select-none"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => handleKeyPress("0")}
                  className="h-14 bg-slate-800 hover:bg-slate-700 active:bg-pink-600 active:text-white rounded-2xl font-mono text-xl font-black text-slate-100 transition shadow-sm border border-slate-700/50 flex items-center justify-center cursor-pointer select-none"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleVerifyPasscode}
                  className="h-14 bg-pink-600 hover:bg-pink-700 text-white rounded-2xl text-xs font-bold transition flex items-center justify-center cursor-pointer uppercase select-none shadow-md"
                >
                  Enter
                </button>
              </div>

              <div className="pt-4 flex items-center justify-center gap-1.5 text-slate-500">
                <ShieldCheck className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-widest font-mono">
                  Secure Core Verification
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="text-xs text-slate-400 hover:text-white underline font-medium block mx-auto cursor-pointer"
              >
                Cancel and return to store
              </button>
            </div>
          </div>
        ) : (
          /* ACTIVE EXCLUSIVE DATABASE DASHBOARD PANEL (DESIGNED FOR MOBILE & DESKTOP) */
          <>
            {/* Header section (Compact on mobile) */}
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between shrink-0 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="bg-pink-600 p-2 rounded-xl text-white">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-black uppercase tracking-widest text-white leading-none">
                      ROCX Control Center
                    </h2>
                    {firebaseSyncError ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[7px] font-black tracking-widest bg-rose-500/15 text-rose-400 border border-rose-500/20 uppercase whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>{" "}
                        Error
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[7px] font-black tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 uppercase whitespace-nowrap">
                        <span className="w-1 h-1 rounded-full bg-emerald-400 animate-ping"></span>{" "}
                        Live Sync
                      </span>
                    )}
                  </div>
                  <span className="text-[9px] text-pink-400 font-extrabold tracking-widest uppercase block mt-1">
                    Administrative Command Room
                  </span>
                </div>
              </div>
              <button
                id="close-admin-unlocked-btn"
                onClick={onClose}
                className="text-slate-400 hover:text-white p-2 hover:bg-white/10 rounded-full transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {firebaseSyncError && (
              <div className="bg-rose-500/10 border-b border-rose-500/20 px-5 py-3.5 flex flex-col gap-1 text-left shrink-0">
                <div className="flex items-center gap-2 text-rose-400 font-extrabold text-[10px] tracking-wider uppercase">
                  <Database className="w-4 h-4 animate-pulse shrink-0" />
                  Firebase Database Syncing Error!
                </div>
                <p className="text-slate-300 text-xs">
                  Bhai check kor details, database sync fail hoche. Nicher main
                  reason direct error copy-te page report korbe:
                </p>
                <code className="bg-slate-950 p-2 rounded-lg font-mono text-[9px] text-rose-300 border border-rose-500/15 overflow-x-auto whitespace-pre-wrap mt-1">
                  {firebaseSyncError}
                </code>
                <p className="text-slate-400 text-[10px] mt-1.5">
                  💡 <strong>How to fix:</strong>
                  <br />• 1. Google <strong>Firebase Console</strong> portal
                  checking-e dynamic authentication list test query active set
                  korun.
                  <br />• 2. <strong>Firestore Database</strong> screen open
                  kore check updates key setup complete block active thakba
                  standard <strong>Test Mode</strong> pattern-e (
                  <code className="text-pink-400 font-mono">
                    allow read, write: if true;
                  </code>
                  ).
                </p>
              </div>
            )}

            {/* Performance metrics banner - Responsive scroll grid */}
            <div className="flex sm:grid sm:grid-cols-4 bg-slate-950 p-3 gap-3 overflow-x-auto shrink-0 select-none scrollbar-thin text-left border-b border-slate-800">
              <div className="bg-slate-900 border border-slate-800/80 p-3 rounded-2xl flex items-center gap-3 shrink-0 w-[160px] sm:w-auto">
                <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
                  <DollarSign className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[8px] text-slate-400 uppercase font-black block">
                    Total Turnover
                  </span>
                  <span className="text-sm sm:text-base font-black text-emerald-400 font-mono">
                    ₹{metrics.totalSales}
                  </span>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 p-3 rounded-2xl flex items-center gap-3 shrink-0 w-[140px] sm:w-auto">
                <div className="p-2 bg-pink-500/10 text-pink-400 rounded-xl">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[8px] text-slate-400 uppercase font-black block">
                    Active Orders
                  </span>
                  <span className="text-sm sm:text-base font-black text-pink-400 font-mono">
                    {metrics.activeOrders}
                  </span>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 p-3 rounded-2xl flex items-center gap-3 shrink-0 w-[140px] sm:w-auto">
                <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[8px] text-slate-400 uppercase font-black block">
                    Sales Registers
                  </span>
                  <span className="text-sm sm:text-base font-black text-amber-400 font-mono">
                    {metrics.totalOrders}
                  </span>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 p-3 rounded-2xl flex items-center gap-3 shrink-0 w-[140px] sm:w-auto">
                <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[8px] text-slate-400 uppercase font-black block">
                    Catalog Items
                  </span>
                  <span className="text-sm sm:text-base font-black text-indigo-400 font-mono">
                    {metrics.itemCount}
                  </span>
                </div>
              </div>
            </div>

            {/* Custom Administration responsive tabs bar */}
            <div className="flex bg-slate-50 border-b border-slate-100 text-[10px] sm:text-xs font-black tracking-wider uppercase px-2 py-0.5 shrink-0 overflow-x-auto scrollbar-none">
              <button
                onClick={() => setActiveTab("orders")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "orders"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>📦 Orders ({orders.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("catalog")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "catalog"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>🎂 Stock & Prices</span>
              </button>
              <button
                onClick={() => setActiveTab("bestsellers")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "bestsellers"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>💖 Best Sellers</span>
              </button>
              <button
                onClick={() => setActiveTab("gifts_curation")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "gifts_curation"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>👫 Gifts Curation</span>
              </button>
              
              <button
                onClick={() => setActiveTab("taste_pick_curation")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "taste_pick_curation"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>😋 Taste Pick</span>
              </button>
<button
                onClick={() => setActiveTab("cakes_curation")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "cakes_curation"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>🎂 Cakes Curation</span>
              </button>
              <button
                onClick={() => setActiveTab("flowers_curation")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "flowers_curation"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>🌸 Flowers Curation</span>
              </button>
              <button
                onClick={() => setActiveTab("birthday_curation")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "birthday_curation"
                    ? "border-amber-600 text-amber-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>🎉 Birthday Curation</span>
              </button>
              <button
                onClick={() => setActiveTab("plants_curation")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "plants_curation"
                    ? "border-emerald-600 text-emerald-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>🪴 Plants Curation</span>
              </button>
              <button
                onClick={() => setActiveTab("purchases")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "purchases"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>📊 Audit Register</span>
              </button>
              <button
                onClick={() => setActiveTab("coupons")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "coupons"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>🎟 Coupons Room ({coupons.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("categories")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "categories"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>📁 Categories ({categories?.length || 0})</span>
              </button>
              <button
                onClick={() => setActiveTab("slider")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "slider"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>🖼 Slider Banners ({slides?.length || 0})</span>
              </button>
              <button
                onClick={() => setActiveTab("gallery")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "gallery"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>✨ Lookbook Gallery ({galleryItems?.length || 0})</span>
              </button>
              <button
                onClick={() => setActiveTab("settings")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "settings"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>🛠 Store Customizer</span>
              </button>
              <button
                onClick={() => setActiveTab("delivery")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "delivery"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>🚚 Delivery & Pricing</span>
              </button>
              <button
                onClick={() => setActiveTab("reviews")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "reviews"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>⭐ Reviews</span>
              </button>
              <button
                onClick={() => setActiveTab("riders")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "riders"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>🛵 Riders Panel ({riders.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("sellers")}
                className={`py-3.5 px-4 flex items-center gap-1.5 border-b-2 shrink-0 transition-all cursor-pointer ${
                  activeTab === "sellers"
                    ? "border-pink-600 text-pink-600"
                    : "border-transparent text-slate-500"
                }`}
              >
                <span>🏬 Sellers ({sellers.length})</span>
              </button>
            </div>

            {/* Inline Save Status & Firebase Sync Readiness Banner */}
            {(saveBanner || !isStoreConfigLoaded) && (
              <div
                className={`px-5 py-2.5 text-xs font-extrabold flex items-center justify-between gap-3 shrink-0 border-b ${
                  saveBanner?.type === "error"
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : saveBanner?.type === "success"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>
                    {saveBanner?.type === "error"
                      ? "⚠️"
                      : saveBanner?.type === "success"
                        ? "✅"
                        : "⏳"}
                  </span>
                  <span>
                    {saveBanner
                      ? saveBanner.text
                      : "Loading saved store settings & photos from Firebase..."}
                  </span>
                </div>
                {saveBanner && saveBanner.type !== "saving" && (
                  <button
                    type="button"
                    onClick={() => setSaveBanner(null)}
                    className="text-current opacity-70 hover:opacity-100 font-black px-2 py-0.5 rounded cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
            )}

            {/* Sticky Unsaved Changes Bar for Store Config & Curation Tabs */}
            {hasUnsavedConfig &&
              localConfig &&
              [
                "settings",
                "taste_pick_curation",
                "cakes_curation",
                "flowers_curation",
                "flower_curation",
                "birthday_curation",
                "plants_curation",
                "reviews",
              ].includes(activeTab) && (
                <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900">
                    <span>⚠️</span>
                    <span>
                      You have unsaved Store Customizer / Curation changes. Save to Firebase before closing.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (storeConfig) {
                          isLocalConfigDirtyRef.current = false;
                          setHasUnsavedConfig(false);
                          setRawLocalConfig(storeConfig);
                          notifyAdmin("success", "Reverted unsaved local edits to saved Firebase state.");
                        }
                      }}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-black uppercase rounded-xl cursor-pointer transition"
                    >
                      Discard Changes
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        saveStoreConfigSafely(
                          localConfig,
                          "All Store Customizer & Curation changes saved permanently to Firebase!",
                        )
                      }
                      className="px-4 py-1.5 bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-black uppercase rounded-xl shadow-xs cursor-pointer transition"
                    >
                      Save All Changes to Firebase
                    </button>
                  </div>
                </div>
              )}

            {/* Scrolling panel dashboard content - WITH GENERATIVE MOBILE SIZE PRECAUTIONS */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/50 text-left">
              {/* TAB 1: LIVE ORDERS MANAGER */}
              {activeTab === "orders" && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-tight">
                      Active Transacting Orders
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      Manage real-time dispatch progress. Status upgrades
                      trigger live client timeline visuals.
                    </p>
                  </div>

                  {/* Status Filters and Date Picker Row */}
                  <div className="flex flex-col md:flex-row gap-3 items-start md:items-center justify-between bg-white p-3.5 rounded-2.5xl border border-slate-150 shadow-sm font-sans">
                    {/* Status filter tabs */}
                    <div className="flex flex-wrap gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                      {[
                        {
                          id: "active",
                          label: "Active Orders",
                          count: orders.filter(
                            (o) =>
                              o.status !== "Delivered" &&
                              !o.status.toLowerCase().includes("cancel"),
                          ).length,
                        },
                        {
                          id: "delivered",
                          label: "Delivered",
                          count: orders.filter((o) => o.status === "Delivered")
                            .length,
                        },
                        {
                          id: "cancelled",
                          label: "Cancelled Orders",
                          count: orders.filter(
                            (o) =>
                              o.status.toLowerCase().includes("cancel") ||
                              o.status ===
                                "Cancelled Due to InAppropriate Reasons",
                          ).length,
                        },
                        {
                          id: "all",
                          label: "All Orders",
                          count: orders.length,
                        },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setOrderStatusFilter(tab.id as any)}
                          className={`px-3 py-1.5 text-xs font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                            orderStatusFilter === tab.id
                              ? "bg-gradient-to-r from-pink-600 to-pink-700 text-white shadow-xs"
                              : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          {tab.label} ({tab.count})
                        </button>
                      ))}
                    </div>

                    {/* Date picker filter */}
                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto font-sans">
                      <span className="text-[10px] font-black uppercase text-slate-400 shrink-0 block text-left">
                        Filter by Date:
                      </span>
                      <div className="relative flex items-center gap-1.5">
                        <input
                          type="date"
                          value={filterDate}
                          onChange={(e) => setFilterDate(e.target.value)}
                          className="bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 px-3 py-1.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer w-full md:w-44"
                        />
                        {filterDate && (
                          <button
                            type="button"
                            onClick={() => setFilterDate("")}
                            className="p-1 px-2.5 text-[10px] font-black uppercase text-rose-600 hover:bg-rose-50 border border-rose-100 rounded-lg shrink-0 cursor-pointer"
                            title="Clear Date"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      {/* Clear All Orders button if orders exist */}
                      {onClearAllOrders && orders.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmModal({
                              isOpen: true,
                              title: "Clear All Orders & Sales",
                              message:
                                "Are you sure you want to clear all orders, total turnover, and sales registers? Products and store configurations will NOT be touched.",
                              onConfirm: () => onClearAllOrders(),
                            });
                          }}
                          className="px-3 py-1.5 text-xs font-black uppercase tracking-wider rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-all flex items-center gap-1.5 cursor-pointer"
                          title="Clear all orders and reset turnover/sales records"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Clear All Orders & Sales
                        </button>
                      )}
                    </div>
                  </div>

                  {/* SEARCH ORDER ID BAR */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setAppliedOrderSearch(orderSearch);
                    }}
                    className="flex gap-2 max-w-md bg-white p-1 rounded-2xl border border-slate-200 shadow-sm"
                  >
                    <div className="relative flex-1 flex items-center pl-3">
                      <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                      <input
                        type="text"
                        placeholder="Search by Order ID..."
                        value={orderSearch}
                        onChange={(e) => {
                          setOrderSearch(e.target.value);
                          if (!e.target.value.trim()) {
                            setAppliedOrderSearch("");
                          }
                        }}
                        className="w-full text-xs font-bold text-slate-700 placeholder-slate-400 bg-transparent py-2 focus:outline-none border-none"
                      />
                      {orderSearch && (
                        <button
                          type="button"
                          onClick={() => {
                            setOrderSearch("");
                            setAppliedOrderSearch("");
                          }}
                          className="p-1 text-slate-400 hover:text-slate-600 rounded-full transition-colors cursor-pointer mr-1"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black uppercase tracking-wider px-4 py-2 rounded-xl transition duration-150 cursor-pointer shrink-0"
                    >
                      Search
                    </button>
                  </form>

                  {appliedOrderSearch.trim() && (
                    <div className="flex items-center gap-2 text-xs text-pink-700 bg-pink-50 border border-pink-100 px-3 py-1.5 rounded-xl w-fit font-black uppercase">
                      <span>Showing results for: "{appliedOrderSearch}"</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOrderSearch("");
                          setAppliedOrderSearch("");
                        }}
                        className="p-0.5 bg-pink-100 hover:bg-pink-200 rounded-full transition duration-150"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {displayedActiveOrders.length === 0 ? (
                    <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-200">
                      <ShoppingBag className="w-10.5 h-10.5 text-slate-300 mx-auto mb-2" />
                      <h4 className="font-extrabold text-slate-600 text-xs">
                        No active orders yet
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Book an order from the front cart and view it register
                        here.
                      </p>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:gap-4">
                      {displayedActiveOrders.map((order) => {
                        const isSearchResult =
                          appliedOrderSearch.trim() &&
                          order.id
                            .toLowerCase()
                            .includes(appliedOrderSearch.trim().toLowerCase());
                        return (
                          <div
                            key={order.id}
                            className={`bg-white rounded-2.5xl p-4.5 sm:p-5 shadow-sm flex flex-col md:flex-row justify-between gap-4 transition-all duration-300 ${
                              isSearchResult
                                ? "border-2 border-pink-500 ring-4 ring-pink-50"
                                : "border border-slate-200"
                            }`}
                          >
                            <div className="space-y-3 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="bg-slate-900 text-white font-mono text-[11px] font-black py-0.5 px-2 rounded-lg">
                                  {order.id}
                                </span>
                                {isSearchResult && (
                                  <span className="bg-pink-600 text-white text-[9px] font-black uppercase py-0.5 px-2 rounded-md flex items-center gap-1 animate-pulse">
                                    🔍 Search Match
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-400 font-semibold">
                                  {order.date}
                                </span>
                                <span className="bg-pink-50 text-pink-700 text-[9px] font-black uppercase py-0.5 px-2.5 rounded-full border border-pink-100">
                                  {order.status}
                                </span>
                                {order.assignedRiderName ? (
                                  <span className="bg-amber-100 text-amber-800 text-[9px] font-black uppercase py-0.5 px-2.5 rounded-full border border-amber-200 flex items-center gap-1">
                                    🛵 {order.assignedRiderName}
                                  </span>
                                ) : (
                                  <span className="bg-slate-100 text-slate-500 text-[9px] font-black uppercase py-0.5 px-2.5 rounded-full border border-slate-200">
                                    No Rider Assigned
                                  </span>
                                )}

                                {onDeleteOrder && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmModal({
                                        isOpen: true,
                                        title: `Delete Order ${order.id}`,
                                        message: `Delete order ${order.id}? This will remove it from active orders, sales records and turnover.`,
                                        onConfirm: () =>
                                          runAsyncSave(
                                            `Deleting order ${order.id}...`,
                                            () => onDeleteOrder(order.id),
                                            `Order ${order.id} deleted permanently.`,
                                          ),
                                      });
                                    }}
                                    className="ml-auto p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    title={`Delete order ${order.id}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-xs">
                                <div>
                                  <span className="text-[9px] text-slate-400 uppercase font-bold block">
                                    Customer Name
                                  </span>
                                  <strong className="text-slate-800 font-extrabold block mt-0.5">
                                    {order.customerName || "N/A"}
                                  </strong>
                                </div>
                                <div>
                                  <span className="text-[9px] text-slate-400 uppercase font-bold block">
                                    Customer Phone
                                  </span>
                                  <span className="text-slate-800 font-mono font-bold block mt-0.5">
                                    {order.customerPhone || "N/A"}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[9px] text-slate-400 uppercase font-bold block">
                                    Consignee Name
                                  </span>
                                  <strong className="text-slate-800 font-extrabold block mt-0.5">
                                    {order.recipientName}
                                  </strong>
                                </div>
                                <div>
                                  <span className="text-[9px] text-slate-400 uppercase font-bold block">
                                    Consignee Phone
                                  </span>
                                  <span className="text-slate-800 font-mono font-bold block mt-0.5">
                                    {order.recipientPhone}
                                  </span>
                                </div>
                                <div className="sm:col-span-2">
                                  <span className="text-[9px] text-slate-400 uppercase font-bold block">
                                    Payment Mode
                                  </span>
                                  <span className="text-slate-700 font-semibold block mt-0.5">
                                    {(() => {
                                      const pm = String(order.paymentMode || "").toLowerCase().trim();
                                      const ps = String(order.paymentStatus || "").toLowerCase().trim();
                                      if (pm.includes("cod") || pm.includes("cash") || ps === "cod") {
                                        return "COD (Cash on Delivery)";
                                      }
                                      if (pm === "online payment" || pm === "upi" || ps === "paid and verified" || ps === "completed") {
                                        return "Paid and Verified";
                                      }
                                      return order.paymentMode || "Online Payment";
                                    })()}
                                  </span>
                                </div>
                                <div className="sm:col-span-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div className="sm:col-span-2">
                                    <span className="text-[9px] text-slate-400 uppercase font-bold block">
                                      Shipping Street Address
                                    </span>
                                    <span className="text-slate-700 font-semibold text-[11px] leading-relaxed block mt-0.5">
                                      {order.streetAddress}
                                    </span>
                                  </div>
                                  {order.city && (
                                    <div>
                                      <span className="text-[9px] text-slate-400 uppercase font-bold block">
                                        City
                                      </span>
                                      <span className="text-slate-700 font-semibold block mt-0.5">
                                        {order.city}
                                      </span>
                                    </div>
                                  )}
                                  {order.pincode && (
                                    <div>
                                      <span className="text-[9px] text-slate-400 uppercase font-bold block">
                                        Pincode
                                      </span>
                                      <span className="text-slate-700 font-semibold block mt-0.5">
                                        {order.pincode}
                                      </span>
                                    </div>
                                  )}
                                  {order.deliveryDate && (
                                    <div>
                                      <span className="text-[9px] text-pink-500 uppercase font-bold block">
                                        Requested Delivery Date
                                      </span>
                                      <span className="text-pink-700 font-black text-[12px] block mt-0.5">
                                        📅 {order.deliveryDate}
                                      </span>
                                    </div>
                                  )}
                                  {order.deliveryTimeSlot && (
                                    <div>
                                      <span className="text-[9px] text-violet-500 uppercase font-bold block">
                                        Requested Time Slot
                                      </span>
                                      <span className="text-violet-700 font-black text-[12px] block mt-0.5">
                                        🕒 {order.deliveryTimeSlot}
                                      </span>
                                    </div>
                                  )}
                                  {order.landmark && (
                                    <div className="sm:col-span-2">
                                      <span className="text-[9px] text-slate-400 uppercase font-bold block">
                                        Landmark
                                      </span>
                                      <span className="text-slate-700 font-semibold block mt-0.5">
                                        {order.landmark}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="pt-2.5 border-t border-slate-100">
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-[9px] text-slate-450 uppercase font-black block">
                                    Purchased Cake / Combo Products ({order.items?.length || 0}{" "}
                                    {(order.items?.length || 0) === 1 ? "Item" : "Items"})
                                  </span>
                                  {(() => {
                                    const sumLine = (order.items || []).reduce((acc, itemRow) => {
                                      const mp = products?.find(
                                        (p) =>
                                          (itemRow.id && p.id === itemRow.id) ||
                                          p.name?.toLowerCase().trim() === itemRow.name?.toLowerCase().trim()
                                      );
                                      const q = Number(itemRow.quantity) || 1;
                                      const u =
                                        itemRow.unitPrice !== undefined
                                          ? Number(itemRow.unitPrice)
                                          : itemRow.price !== undefined
                                          ? Number(itemRow.price)
                                          : mp?.price !== undefined
                                          ? Number(mp.price)
                                          : 0;
                                      const lt = itemRow.lineTotal !== undefined ? Number(itemRow.lineTotal) : u * q;
                                      return acc + (isNaN(lt) ? 0 : lt);
                                    }, 0);
                                    if (sumLine <= 0) return null;
                                    return (
                                      <span className="text-[10px] font-black text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                                        Items Sum: ₹{sumLine}
                                      </span>
                                    );
                                  })()}
                                </div>
                                <div className="space-y-2">
                                  {order.items.map((it, i) => {
                                    const matchingProd = products?.find(
                                      (p) =>
                                        (it.id && p.id === it.id) ||
                                        p.name?.toLowerCase().trim() === it.name?.toLowerCase().trim()
                                    );
                                    const displayImg =
                                      it.productImage ||
                                      matchingProd?.image ||
                                      (matchingProd?.images && matchingProd.images[0]) ||
                                      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=150&q=80";
                                    const qty = Number(it.quantity) || 1;
                                    const unitPrice =
                                      it.unitPrice !== undefined
                                        ? Number(it.unitPrice)
                                        : it.price !== undefined
                                        ? Number(it.price)
                                        : matchingProd?.price !== undefined
                                        ? Number(matchingProd.price)
                                        : null;
                                    const lineTotal =
                                      it.lineTotal !== undefined
                                        ? Number(it.lineTotal)
                                        : unitPrice !== null
                                        ? unitPrice * qty
                                        : null;

                                    return (
                                      <div
                                        key={i}
                                        className="bg-slate-50 border border-slate-150 p-2.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-slate-800 leading-snug"
                                      >
                                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                          <img
                                            src={displayImg}
                                            alt={it.name}
                                            className="w-10 h-10 object-cover rounded-lg border border-slate-200 bg-white shrink-0 shadow-3xs"
                                            onError={(e) => {
                                              const imgEl = e.target as HTMLImageElement;
                                              if (imgEl.dataset.fallbackApplied) return;
                                              if (matchingProd?.image && imgEl.src !== matchingProd.image) {
                                                imgEl.src = matchingProd.image;
                                              } else {
                                                imgEl.dataset.fallbackApplied = "1";
                                                imgEl.src =
                                                  "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=150&q=80";
                                              }
                                            }}
                                          />
                                          <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                              <span className="font-mono text-[10px] bg-slate-900 text-white font-extrabold px-1.5 py-0.5 rounded shrink-0">
                                                x{qty}
                                              </span>
                                              <strong className="text-slate-850 font-black truncate">
                                                {it.name}
                                              </strong>
                                            </div>
                                            {(() => {
                                              const parsedShape =
                                                it.selectedShape ||
                                                it.options?.match(/Shape:\s*([^\]\n\r\t|]+)/i)?.[1]?.trim();
                                              return parsedShape ? (
                                                <span className="inline-flex items-center gap-1 bg-purple-50 text-purple-800 border border-purple-200 px-2 py-0.5 rounded-md text-[9.5px] font-black mt-1 mr-1.5">
                                                  🎂 Shape: {parsedShape}
                                                </span>
                                              ) : null;
                                            })()}
                                            {it.options && (
                                              <p className="text-[9.5px] text-slate-500 font-mono mt-0.5 truncate max-w-sm">
                                                ({it.options})
                                              </p>
                                            )}
                                          </div>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-1 sm:pl-0">
                                          {/* Individual Product Price Breakdown */}
                                          <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-right shadow-3xs">
                                            {unitPrice !== null && lineTotal !== null ? (
                                              <>
                                                <div className="text-[12px] font-black text-slate-900 leading-tight">
                                                  ₹{lineTotal}
                                                </div>
                                                <div className="text-[9px] font-bold text-slate-500 font-mono">
                                                  ₹{unitPrice} × {qty}
                                                </div>
                                              </>
                                            ) : (
                                              <div className="text-[10px] font-bold text-slate-400">
                                                Qty: {qty}
                                              </div>
                                            )}
                                          </div>

                                          {/* Customer custom photo attachment preview */}
                                          {it.photoUrl && (
                                            <div className="flex items-center gap-2 bg-pink-50 border border-pink-100 p-1.5 rounded-lg shrink-0 font-sans">
                                              <div className="flex items-center gap-1.5">
                                                <span className="text-[8px] font-black uppercase text-pink-700 tracking-wider">
                                                  Customer Photo:
                                                </span>
                                                <img
                                                  src={it.photoUrl}
                                                  alt="Customer uploaded"
                                                  className="w-8 h-8 object-cover rounded-md border border-pink-200 bg-white shrink-0 shadow-3xs"
                                                  onError={(e) => {
                                                    const imgEl = e.target as HTMLImageElement;
                                                    if (imgEl.dataset.fallbackApplied) return;
                                                    imgEl.dataset.fallbackApplied = "1";
                                                    imgEl.src =
                                                      "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=150&q=80";
                                                  }}
                                                />
                                              </div>
                                              <a
                                                href={it.photoUrl}
                                                download={`order_${order.id}_photo.jpg`}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  const a =
                                                    document.createElement("a");
                                                  a.href = it.photoUrl as string;
                                                  a.download = `order_${order.id}_photo.jpg`;
                                                  document.body.appendChild(a);
                                                  a.click();
                                                  document.body.removeChild(a);
                                                }}
                                                className="bg-white hover:bg-pink-100 text-pink-700 px-2 py-1 border border-pink-200 rounded text-[9px] font-black tracking-wide uppercase transition-colors shrink-0 shadow-xs"
                                              >
                                                Download
                                              </a>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                            <div className="pt-3 sm:pt-0 md:w-[250px] border-t md:border-t-0 md:border-l border-slate-100 pl-0 md:pl-4 flex flex-col justify-between gap-3">
                              <div className="flex flex-col gap-2">
                                <div>
                                  <span className="text-[9px] text-slate-400 uppercase font-black block">
                                    Bill Payment ({order.paymentMode})
                                  </span>
                                  {(() => {
                                    const itemsSumFromOrder = (order.items || []).reduce((sum, it) => {
                                      const matchingProd = products?.find(
                                        (p) =>
                                          (it.id && p.id === it.id) ||
                                          p.name?.toLowerCase().trim() === it.name?.toLowerCase().trim()
                                      );
                                      const q = Number(it.quantity) || 1;
                                      const u =
                                        it.unitPrice !== undefined
                                          ? Number(it.unitPrice)
                                          : it.price !== undefined
                                          ? Number(it.price)
                                          : matchingProd?.price !== undefined
                                          ? Number(matchingProd.price)
                                          : 0;
                                      const lt = it.lineTotal !== undefined ? Number(it.lineTotal) : u * q;
                                      return sum + (isNaN(lt) ? 0 : lt);
                                    }, 0);
                                    const deliveryFeeVal = Number(order.deliveryFee || 0);
                                    const productSubtotalVal =
                                      order.itemsSubtotal !== undefined && order.itemsSubtotal !== null
                                        ? Number(order.itemsSubtotal)
                                        : itemsSumFromOrder > 0
                                        ? itemsSumFromOrder
                                        : Math.max(0, Number(order.total || 0) - deliveryFeeVal);
                                    const explicitDiscountVal = Number(order.discountAmount || 0);
                                    const discountVal =
                                      explicitDiscountVal > 0
                                        ? explicitDiscountVal
                                        : Math.max(0, productSubtotalVal + deliveryFeeVal - Number(order.total || 0));
                                    const discountRuleLabel =
                                      order.couponDiscountType === "percentage" && order.couponDiscountValue
                                        ? `${order.couponDiscountValue}% OFF`
                                        : order.couponDiscountType === "flat" && order.couponDiscountValue
                                        ? `Flat ₹${order.couponDiscountValue} OFF`
                                        : "";

                                    return (
                                      <div className="flex flex-col gap-1.5 mt-1.5 text-xs">
                                        <div className="flex justify-between text-slate-600">
                                          <span>Products Subtotal:</span>
                                          <span className="font-bold text-slate-800">₹{productSubtotalVal}</span>
                                        </div>

                                        {discountVal > 0 || order.couponCode ? (
                                          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-1.5 space-y-0.5">
                                            <div className="flex justify-between items-center text-emerald-800 font-black">
                                              <span className="text-[11px]">
                                                Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                                              </span>
                                              <span className="font-mono text-xs">- ₹{discountVal}</span>
                                            </div>
                                            {discountRuleLabel && (
                                              <span className="text-[9px] font-bold text-emerald-700 uppercase block">
                                                Applied Offer: {discountRuleLabel}
                                              </span>
                                            )}
                                          </div>
                                        ) : (
                                          <div className="flex justify-between text-slate-400 text-[11px]">
                                            <span>Discount Applied:</span>
                                            <span className="font-semibold">None (₹0)</span>
                                          </div>
                                        )}

                                        <div className="flex justify-between text-slate-600">
                                          <span>Delivery Fee:</span>
                                          <span className="font-semibold">₹{deliveryFeeVal}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-900 border-t border-slate-100 pt-1.5 mt-0.5">
                                          <span className="font-black">Total Price:</span>
                                          <span className="font-black text-base text-pink-600">₹{order.total}</span>
                                        </div>
                                      </div>
                                    );
                                  })()}
                                </div>
                                <div className="flex items-center mt-1">
                                  {(() => {
                                    const pm = String(order.paymentMode || "").toLowerCase().trim();
                                    const ps = String(order.paymentStatus || "").toLowerCase().trim();
                                    const isCod = pm.includes("cod") || pm.includes("cash") || ps === "cod";
                                    if (isCod && ps !== "completed") {
                                      return (
                                        <span className="text-[10px] font-black text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200">
                                          Cash on Delivery (COD)
                                        </span>
                                      );
                                    }
                                    return (
                                      <span className="text-[10px] font-black text-emerald-805 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                                        Paid &amp; Verified
                                      </span>
                                    );
                                  })()}
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <label className="text-[9px] text-slate-400 uppercase font-black block">
                                  Update Dispatch State
                                </label>
                                <select
                                  id={`status-update-combobox-${order.id}`}
                                  value={order.status}
                                  onChange={(e) =>
                                    onUpdateOrderStatus(
                                      order.id,
                                      e.target.value,
                                    )
                                  }
                                  className="w-full text-xs font-black py-3 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer text-slate-800"
                                >
                                  {orderStatuses.map((os) => (
                                    <option key={os} value={os}>
                                      {os}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="space-y-1.5">
                                <label className="text-[9px] text-amber-600 uppercase font-black block flex items-center gap-1">
                                  🛵 Assign Delivery Rider
                                </label>
                                <select
                                  value={order.assignedRiderId || ""}
                                  onChange={(e) => {
                                    const riderId = e.target.value;
                                    const matchingRider = riders.find(
                                      (r) => r.id === riderId,
                                    );
                                    const riderName = matchingRider
                                      ? matchingRider.name
                                      : "";
                                    if (onAssignRider) {
                                      onAssignRider(
                                        order.id,
                                        riderId,
                                        riderName,
                                      );
                                    }
                                  }}
                                  className="w-full text-xs font-black py-3 px-3 bg-amber-50/70 border border-amber-200/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer text-amber-900"
                                >
                                  <option
                                    value=""
                                    className="text-slate-400 font-bold"
                                  >
                                    Unassigned (Click to Assign)
                                  </option>
                                  {riders.map((rider) => (
                                    <option
                                      key={rider.id}
                                      value={rider.id}
                                      className="text-slate-800 font-bold"
                                    >
                                      {rider.name}{" "}
                                      {rider.email ? `(${rider.email})` : ""}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB ORG: PERSONALIZED BEST SELLERS MANAGER */}
              {activeTab === "bestsellers" && (
                <div className="space-y-6">
                  <div className="bg-white rounded-3xl p-5 border border-pink-100 shadow-sm text-left">
                    <h3 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-1.5 uppercase tracking-tight">
                      <span>💖</span> Personalized Best Sellers Sequence
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Arrange products and feature new ones at the beginning of
                      the slider. Left-to-right carousel display strictly
                      follows the ascending sequence numbering below.
                    </p>

                    <div className="mt-5 space-y-3">
                      {personalisedBestSellers.length === 0 ? (
                        <div className="text-center py-8 text-slate-400 font-mono text-xs border border-dashed border-slate-200 rounded-2xl">
                          No products promoted to Best Sellers list yet. Choose
                          catalog items to showcase.
                        </div>
                      ) : (
                        personalisedBestSellers.map((prod, idx) => {
                          const originalSeq =
                            prod.personalisedBestSellerOrder ?? idx + 1;
                          return (
                            <div
                              key={prod.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
                                  <img
                                    src={prod.image}
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                    alt=""
                                  />
                                </div>
                                <div>
                                  <h4 className="text-xs font-black text-slate-800 line-clamp-1">
                                    {prod.name}
                                  </h4>
                                  <span className="text-[10px] text-pink-700 font-bold bg-pink-50 px-2 py-0.5 rounded-full uppercase mt-1 inline-block">
                                    {prod.category}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-4 self-end sm:self-auto shrink-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] text-slate-400 font-bold uppercase shrink-0">
                                    Sequence Order:
                                  </span>
                                  <input
                                    type="number"
                                    min="1"
                                    className="w-14 p-1.5 text-center text-xs font-black font-mono bg-white border border-slate-200 rounded-lg focus:ring-1 focus:ring-pink-500"
                                    value={originalSeq}
                                    onChange={(e) => {
                                      const newOrder =
                                        parseInt(e.target.value) || 1;
                                      void runAsyncSave(
                                        `Updating sequence order for "${prod.name}"...`,
                                        () =>
                                          onUpdateProduct({
                                            ...prod,
                                            personalisedBestSellerOrder: newOrder,
                                            isPersonalisedBestSeller: true,
                                          }),
                                        `"${prod.name}" sequence updated!`,
                                      );
                                    }}
                                  />
                                </div>

                                <button
                                  onClick={() =>
                                    runAsyncSave(
                                      "Updating best sellers...",
                                      () =>
                                        onUpdateProduct({
                                          ...prod,
                                          isPersonalisedBestSeller: false,
                                        }),
                                      "Removed from Personalized Best Sellers list.",
                                    )
                                  }
                                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition duration-150 cursor-pointer"
                                  title="Remove Best Seller"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl p-5 border border-slate-200/60 shadow-sm text-left">
                    <h3 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-1.5 uppercase tracking-tight">
                      <span>➕</span> Promote Store Products
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Search any library product in the active catalog and
                      instantly promote them to exhibit in the Best Sellers
                      collection.
                    </p>

                    <div className="mt-4">
                      {(() => {
                        const activeBestsellerIds = new Set(
                          personalisedBestSellers.map((p) => p.id),
                        );
                        const remainderProducts = products.filter(
                          (p) => !activeBestsellerIds.has(p.id),
                        );

                        if (remainderProducts.length === 0) {
                          return (
                            <p className="text-xs text-center py-4 text-slate-400 font-mono">
                              All products are already featured!
                            </p>
                          );
                        }

                        return (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
                            {remainderProducts.map((prod) => (
                              <div
                                key={prod.id}
                                className="flex items-center justify-between p-2.5 bg-slate-50/70 rounded-xl border border-slate-100 hover:bg-slate-50 transition"
                              >
                                <div className="flex items-center gap-2.5 truncate">
                                  <div className="w-9 h-9 rounded-lg overflow-hidden bg-white border border-slate-250 shrink-0">
                                    <img
                                      src={prod.image}
                                      className="w-full h-full object-cover"
                                      referrerPolicy="no-referrer"
                                      alt=""
                                    />
                                  </div>
                                  <div className="truncate text-left text-xs">
                                    <h5
                                      className="font-bold text-slate-800 truncate"
                                      title={prod.name}
                                    >
                                      {prod.name}
                                    </h5>
                                    <span className="text-[9px] text-slate-400 font-mono uppercase">
                                      {prod.category}
                                    </span>
                                  </div>
                                </div>

                                <button
                                  onClick={() =>
                                    runAsyncSave(
                                      `Promoting "${prod.name}"...`,
                                      () =>
                                        onUpdateProduct({
                                          ...prod,
                                          isPersonalisedBestSeller: true,
                                          personalisedBestSellerOrder: 1, // default at the front list!
                                        }),
                                      `"${prod.name}" promoted to Best Sellers and saved!`,
                                    )
                                  }
                                  className="px-2.5 py-1.5 text-[9.5px] font-black uppercase text-pink-700 bg-pink-50 hover:bg-pink-100 rounded-lg shrink-0 cursor-pointer transition"
                                >
                                  Feature
                                </button>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}
              
              {activeTab === "gifts_curation" && (
                <div className="space-y-6">
                  <div className="bg-white rounded-3xl p-5 border border-pink-100 shadow-sm text-left">
                    <h3 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-1.5 uppercase tracking-tight mb-4">
                      <span>👫</span> Gifts for Him & Her Curation
                    </h3>
                    <p className="text-xs text-slate-500 mb-6 font-semibold">Select products to feature under the Gifts for Him and Gifts for Her banners on the homepage.</p>

                    <div className="relative mb-6">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search products..."
                        className="w-full pl-9 pr-4 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                        onChange={(e) => {
                          const val = e.target.value.toLowerCase();
                          const items = document.querySelectorAll(".gifts-curation-item");
                          items.forEach((item) => {
                            const title = item.getAttribute("data-name")?.toLowerCase() || "";
                            if (title.includes(val)) {
                              (item as HTMLElement).style.display = "flex";
                            } else {
                              (item as HTMLElement).style.display = "none";
                            }
                          });
                        }}
                      />
                    </div>
                    <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                      {products.map((prod) => {
                        const isHim = prod.categories?.includes("gifts_for_him") || prod.category === "gifts_for_him";
                        const isHer = prod.categories?.includes("gifts_for_her") || prod.category === "gifts_for_her";
                        return (
                          <div
                            key={prod.id}
                            data-name={prod.name}
                            className="gifts-curation-item flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-2xl"
                          >
                            <div className="flex items-center gap-3 w-1/2">
                              <img src={prod.image} className="w-12 h-12 object-cover rounded-xl" alt={prod.name} />
                              <div>
                                <h4 className="font-extrabold text-xs text-slate-800 line-clamp-1">{prod.name}</h4>
                                <span className="text-[9px] font-bold text-slate-500 uppercase">{prod.category}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  const cats = prod.categories ? [...prod.categories] : [];
                                  if (isHim) {
                                    const idx = cats.indexOf("gifts_for_him");
                                    if (idx > -1) cats.splice(idx, 1);
                                  } else {
                                    if (!cats.includes("gifts_for_him")) cats.push("gifts_for_him");
                                  }
                                  void runAsyncSave(
                                    `Updating Gifts for Him for "${prod.name}"...`,
                                    () => onUpdateProduct({ ...prod, categories: cats }),
                                    `"${prod.name}" Gifts for Him mapping saved!`,
                                  );
                                }}
                                className={`px-3 py-1.5 text-[9px] font-black uppercase rounded-lg transition-colors border cursor-pointer ${isHim ? "bg-sky-500 text-white border-sky-600" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
                              >
                                {isHim ? "✓ In Him" : "+ Him"}
                              </button>
                              <button
                                onClick={() => {
                                  const cats = prod.categories ? [...prod.categories] : [];
                                  if (isHer) {
                                    const idx = cats.indexOf("gifts_for_her");
                                    if (idx > -1) cats.splice(idx, 1);
                                  } else {
                                    if (!cats.includes("gifts_for_her")) cats.push("gifts_for_her");
                                  }
                                  void runAsyncSave(
                                    `Updating Gifts for Her for "${prod.name}"...`,
                                    () => onUpdateProduct({ ...prod, categories: cats }),
                                    `"${prod.name}" Gifts for Her mapping saved!`,
                                  );
                                }}
                                className={`px-3 py-1.5 text-[9px] font-black uppercase rounded-lg transition-colors border cursor-pointer ${isHer ? "bg-pink-500 text-white border-pink-600" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
                              >
                                {isHer ? "✓ In Her" : "+ Her"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              
              {activeTab === "taste_pick_curation" && (
                <div className="space-y-6">
                  <div className="bg-white rounded-3xl p-5 border border-pink-100 shadow-sm text-left">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div>
                        <h3 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-1.5 uppercase tracking-tight">
                          <span>😋</span> Taste Pick Curation (Product Tags)
                        </h3>
                        <p className="text-xs text-slate-500 font-semibold mt-0.5">Select which flavor section each cake belongs to in the "Your Taste Pick" area.</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCurationCakesOnly(true)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border cursor-pointer ${curationCakesOnly ? "bg-pink-600 text-white border-pink-600" : "bg-white text-slate-600 border-slate-200"}`}
                        >
                          🎂 Cakes Only
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurationCakesOnly(false)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border cursor-pointer ${!curationCakesOnly ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200"}`}
                        >
                          All Items
                        </button>
                      </div>
                    </div>
                    <div className="relative mb-6">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search products..."
                        className="w-full pl-9 pr-4 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                        onChange={(e) => {
                          const val = e.target.value.toLowerCase();
                          const items = document.querySelectorAll(".taste-pick-curation-item");
                          items.forEach((item) => {
                            const title = item.getAttribute("data-name")?.toLowerCase() || "";
                            if (title.includes(val)) {
                              (item as HTMLElement).style.display = "flex";
                            } else {
                              (item as HTMLElement).style.display = "none";
                            }
                          });
                        }}
                      />
                    </div>
                    <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                      {products.filter((p) => !curationCakesOnly || isCakeProduct(p)).map((prod) => {
                        return (
                          <div
                            key={prod.id}
                            data-name={prod.name}
                            className="taste-pick-curation-item flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-2xl flex-wrap gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-[150px]">
                              <img src={prod.image} className="w-12 h-12 object-cover rounded-xl" alt={prod.name} />
                              <div>
                                <h4 className="font-extrabold text-xs text-slate-800 line-clamp-1 max-w-[150px]">{prod.name}</h4>
                                <span className="text-[9px] font-bold text-slate-500 uppercase">{prod.category}</span>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {(storeConfig?.tastePickSubcategories?.length ? storeConfig.tastePickSubcategories : [
  { id: "taste_chocolate", name: "Chocolate", tag: "Rich & Dark", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_vanilla", name: "Vanilla", tag: "Classic Delight", image: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_strawberry", name: "Strawberry", tag: "Berry Love", image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_butterscotch", name: "Butterscotch", tag: "Crunchy & Sweet", image: "https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_blackforest", name: "Black Forest", tag: "Cherry & Cream", image: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_redvelvet", name: "Red Velvet", tag: "Lush & Soft", image: "https://images.unsplash.com/photo-1586788224331-947f68671caf?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_pineapple", name: "Pineapple", tag: "Tropical", image: "https://images.unsplash.com/photo-1517593674696-6e3e1572c4ce?auto=format&fit=crop&w=400&q=80" },
  { id: "taste_fruit", name: "Fruit Cake", tag: "Fresh & Healthy", image: "https://images.unsplash.com/photo-1599818815187-578500249870?auto=format&fit=crop&w=400&q=80" }
]).map((flavor) => {
                                const isAssigned = prod.categories?.includes(flavor.id) || prod.category === flavor.id;
                                return (
                                  <button
                                    key={flavor.id}
                                    onClick={() => {
                                      const cats = prod.categories ? [...prod.categories] : [];
                                      if (isAssigned) {
                                        const idx = cats.indexOf(flavor.id);
                                        if (idx > -1) cats.splice(idx, 1);
                                      } else {
                                        if (!cats.includes(flavor.id)) cats.push(flavor.id);
                                      }
                                      void runAsyncSave(
                                        `Updating Taste Pick for "${prod.name}"...`,
                                        () => onUpdateProduct({ ...prod, categories: cats }),
                                        `"${prod.name}" Taste Pick saved!`,
                                      );
                                    }}
                                    className={`px-3 py-1.5 text-[9px] font-black uppercase rounded-lg transition-colors border cursor-pointer ${isAssigned ? "bg-pink-500 text-white border-pink-600" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
                                  >
                                    {isAssigned ? `✓ ${flavor.name.replace(' (Taste Pick)', '')}` : `+ ${flavor.name.replace(' (Taste Pick)', '')}`}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

{activeTab === "cakes_curation" && (
                <div className="space-y-6">
                  <div className="bg-white rounded-3xl p-5 border border-pink-100 shadow-sm text-left">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div>
                        <h3 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-1.5 uppercase tracking-tight">
                          <span>🎂</span> Cakes Curation (Him / Her / With Flowers)
                        </h3>
                        <p className="text-xs text-slate-500 font-semibold mt-0.5">Select cakes to feature under Cakes for Him, Cakes for Her, and Cakes with Flowers sections.</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCurationCakesOnly(true)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border cursor-pointer ${curationCakesOnly ? "bg-pink-600 text-white border-pink-600" : "bg-white text-slate-600 border-slate-200"}`}
                        >
                          🎂 Cakes Only
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurationCakesOnly(false)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border cursor-pointer ${!curationCakesOnly ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200"}`}
                        >
                          All Items
                        </button>
                      </div>
                    </div>

                    <div className="relative mb-6">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search cakes..."
                        className="w-full pl-9 pr-4 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                        onChange={(e) => {
                          const val = e.target.value.toLowerCase();
                          const items = document.querySelectorAll(".cakes-curation-item");
                          items.forEach((item) => {
                            const title = item.getAttribute("data-name")?.toLowerCase() || "";
                            if (title.includes(val)) {
                              (item as HTMLElement).style.display = "flex";
                            } else {
                              (item as HTMLElement).style.display = "none";
                            }
                          });
                        }}
                      />
                    </div>
                    <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                      {products.filter((p) => !curationCakesOnly || isCakeProduct(p)).map((prod) => {
                        const isHim = prod.categories?.includes("cakes_for_him") || prod.category === "cakes_for_him";
                        const isHer = prod.categories?.includes("cakes_for_her") || prod.category === "cakes_for_her";
                        const isFlowers = prod.categories?.includes("cakes_with_flowers") || prod.category === "cakes_with_flowers";
                        return (
                          <div
                            key={prod.id}
                            data-name={prod.name}
                            className="cakes-curation-item flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-2xl flex-wrap gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-[150px]">
                              <img src={prod.image} className="w-12 h-12 object-cover rounded-xl" alt={prod.name} />
                              <div>
                                <h4 className="font-extrabold text-xs text-slate-800 line-clamp-1 max-w-[150px]">{prod.name}</h4>
                                <span className="text-[9px] font-bold text-slate-500 uppercase">{prod.category}</span>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                onClick={() => {
                                  const cats = prod.categories ? [...prod.categories] : [];
                                  if (isHim) {
                                    const idx = cats.indexOf("cakes_for_him");
                                    if (idx > -1) cats.splice(idx, 1);
                                  } else {
                                    if (!cats.includes("cakes_for_him")) cats.push("cakes_for_him");
                                  }
                                  void runAsyncSave(
                                    `Updating Cakes for Him for "${prod.name}"...`,
                                    () => onUpdateProduct({ ...prod, categories: cats }),
                                    `"${prod.name}" Cakes for Him saved!`,
                                  );
                                }}
                                className={`px-3 py-1.5 text-[9px] font-black uppercase rounded-lg transition-colors border cursor-pointer ${isHim ? "bg-sky-500 text-white border-sky-600" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
                              >
                                {isHim ? "✓ In Him" : "+ Him"}
                              </button>
                              <button
                                onClick={() => {
                                  const cats = prod.categories ? [...prod.categories] : [];
                                  if (isHer) {
                                    const idx = cats.indexOf("cakes_for_her");
                                    if (idx > -1) cats.splice(idx, 1);
                                  } else {
                                    if (!cats.includes("cakes_for_her")) cats.push("cakes_for_her");
                                  }
                                  void runAsyncSave(
                                    `Updating Cakes for Her for "${prod.name}"...`,
                                    () => onUpdateProduct({ ...prod, categories: cats }),
                                    `"${prod.name}" Cakes for Her saved!`,
                                  );
                                }}
                                className={`px-3 py-1.5 text-[9px] font-black uppercase rounded-lg transition-colors border cursor-pointer ${isHer ? "bg-pink-500 text-white border-pink-600" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
                              >
                                {isHer ? "✓ In Her" : "+ Her"}
                              </button>
                              <button
                                onClick={() => {
                                  const cats = prod.categories ? [...prod.categories] : [];
                                  if (isFlowers) {
                                    const idx = cats.indexOf("cakes_with_flowers");
                                    if (idx > -1) cats.splice(idx, 1);
                                  } else {
                                    if (!cats.includes("cakes_with_flowers")) cats.push("cakes_with_flowers");
                                  }
                                  void runAsyncSave(
                                    `Updating Cakes with Flowers for "${prod.name}"...`,
                                    () => onUpdateProduct({ ...prod, categories: cats }),
                                    `"${prod.name}" Cakes with Flowers saved!`,
                                  );
                                }}
                                className={`px-3 py-1.5 text-[9px] font-black uppercase rounded-lg transition-colors border cursor-pointer ${isFlowers ? "bg-emerald-500 text-white border-emerald-600" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
                              >
                                {isFlowers ? "✓ With Flowers" : "+ With Flowers"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "flowers_curation" && (
                <div className="space-y-6">
                  <FlowersCurationTab
                    localConfig={localConfig}
                    setLocalConfig={setLocalConfig}
                    onUpdateStoreConfig={(cfg) =>
                      saveStoreConfigSafely(cfg, "Flowers Curation saved permanently to Firebase!")
                    }
                    onNotify={notifyAdmin}
                    products={products}
                  />

                  <div className="bg-white rounded-3xl p-5 border border-pink-100 shadow-sm text-left">
                    <h3 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-1.5 uppercase tracking-tight mb-4">
                      <span>🌸</span> Flowers Product Categories Curation
                    </h3>
                    <p className="text-xs text-slate-500 mb-6 font-semibold">Select products to feature under Flowers with Cakes and Flowers with Chocolates sections.</p>

                    <div className="relative mb-6">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search products..."
                        className="w-full pl-9 pr-4 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                        onChange={(e) => {
                          const val = e.target.value.toLowerCase();
                          const items = document.querySelectorAll(".flowers-curation-item");
                          items.forEach((item) => {
                            const title = item.getAttribute("data-name")?.toLowerCase() || "";
                            if (title.includes(val)) {
                              (item as HTMLElement).style.display = "flex";
                            } else {
                              (item as HTMLElement).style.display = "none";
                            }
                          });
                        }}
                      />
                    </div>
                    <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                      {products.map((prod) => {
                        const isCakes = prod.categories?.includes("flowers_with_cakes") || prod.category === "flowers_with_cakes";
                        const isChocolates = prod.categories?.includes("flowers_with_chocolates") || prod.category === "flowers_with_chocolates";
                        return (
                          <div
                            key={prod.id}
                            data-name={prod.name}
                            className="flowers-curation-item flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-2xl flex-wrap gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-[150px]">
                              <img src={prod.image} className="w-12 h-12 object-cover rounded-xl" alt={prod.name} />
                              <div>
                                <h4 className="font-extrabold text-xs text-slate-800 line-clamp-1 max-w-[150px]">{prod.name}</h4>
                                <span className="text-[9px] font-bold text-slate-500 uppercase">{prod.category}</span>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                onClick={() => {
                                  const cats = prod.categories ? [...prod.categories] : [];
                                  if (isCakes) {
                                    const idx = cats.indexOf("flowers_with_cakes");
                                    if (idx > -1) cats.splice(idx, 1);
                                  } else {
                                    if (!cats.includes("flowers_with_cakes")) cats.push("flowers_with_cakes");
                                  }
                                  void runAsyncSave(
                                    `Updating Flowers with Cakes for "${prod.name}"...`,
                                    () => onUpdateProduct({ ...prod, categories: cats }),
                                    `"${prod.name}" Flowers with Cakes saved!`,
                                  );
                                }}
                                className={`px-3 py-1.5 text-[9px] font-black uppercase rounded-lg transition-colors border cursor-pointer ${isCakes ? "bg-amber-500 text-white border-amber-600" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
                              >
                                {isCakes ? "✓ With Cakes" : "+ With Cakes"}
                              </button>
                              <button
                                onClick={() => {
                                  const cats = prod.categories ? [...prod.categories] : [];
                                  if (isChocolates) {
                                    const idx = cats.indexOf("flowers_with_chocolates");
                                    if (idx > -1) cats.splice(idx, 1);
                                  } else {
                                    if (!cats.includes("flowers_with_chocolates")) cats.push("flowers_with_chocolates");
                                  }
                                  void runAsyncSave(
                                    `Updating Flowers with Chocolates for "${prod.name}"...`,
                                    () => onUpdateProduct({ ...prod, categories: cats }),
                                    `"${prod.name}" Flowers with Chocolates saved!`,
                                  );
                                }}
                                className={`px-3 py-1.5 text-[9px] font-black uppercase rounded-lg transition-colors border cursor-pointer ${isChocolates ? "bg-purple-500 text-white border-purple-600" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
                              >
                                {isChocolates ? "✓ With Chocolates" : "+ With Chocolates"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Note: birthday_curation & plants_curation render below in the unified curation block */}

              {/* TAB 2: CATALOG STOCK MANAGER */}
              {activeTab === "catalog" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Register Item form card */}
                  <div className="lg:col-span-5 bg-white border border-slate-200 p-4.5 sm:p-5 rounded-2.5xl space-y-4">
                    <div className="flex items-center gap-2 text-slate-900 border-b border-slate-100 pb-3">
                      <PlusCircle className="w-5 h-5 text-indigo-500" />
                      <h4 className="text-xs sm:text-xs font-black uppercase tracking-wider">
                        Add Item To Catalog Database
                      </h4>
                    </div>

                    <form
                      onSubmit={handleAddNewProduct}
                      className="space-y-4 text-xs"
                    >
                      <div className="space-y-1">
                        <label className="font-extrabold text-slate-700 block">
                          Product Name *
                        </label>
                        <input
                          type="text"
                          placeholder="E.g. Strawberry Velvet Cream Cake"
                          value={newProdName}
                          onChange={(e) => setNewProdName(e.target.value)}
                          className="w-full text-xs font-semibold p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-700 block">
                            Base Price (₹) *
                          </label>
                          <input
                            type="number"
                            placeholder="649"
                            value={newProdPrice}
                            onChange={(e) => setNewProdPrice(e.target.value)}
                            className="w-full text-xs p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono font-bold"
                            required
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-705 block">
                            Old Price (₹)
                          </label>
                          <input
                            type="number"
                            placeholder="e.g. 799"
                            value={newProdOriginalPrice}
                            onChange={(e) =>
                              setNewProdOriginalPrice(e.target.value)
                            }
                            className="w-full text-xs p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-700 block">
                            Primary Category (Optional)
                          </label>
                          <select
                            value={newProdCategory}
                            onChange={(e) => {
                              const selected = e.target.value as CategoryID;
                              setNewProdCategory(selected);
                              if (selected) {
                                // clear if primary changes to prevent conflicts
                                setNewProdCategories((prev) =>
                                  prev.filter((c) => c !== selected),
                                );
                              }
                            }}
                            className="w-full text-xs font-bold p-3 bg-white border border-slate-200 rounded-xl focus:outline-none cursor-pointer"
                          >
                            <option value="">None (Subcategory only)</option>
                            {categories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="font-extrabold text-slate-700 block">
                          Product Rating (1.0 - 5.0) *
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="1"
                          max="5"
                          placeholder="5.0"
                          value={newProdRating}
                          onChange={(e) => setNewProdRating(e.target.value)}
                          className="w-full text-xs p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono font-bold"
                          required
                        />
                      </div>

                      <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-2xl flex items-center justify-between">
                        <div>
                          <label className="font-extrabold text-slate-705 block text-[10px] uppercase">
                            Enable Customize Photo Upload
                          </label>
                          <span className="text-[9px] text-slate-400 font-bold block">
                            Allow upload of customer photos
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={newProdPhotoUpload}
                          onChange={(e) =>
                            setNewProdPhotoUpload(e.target.checked)
                          }
                          className="w-5 h-5 rounded border-slate-300 text-pink-600 focus:ring-pink-500 cursor-pointer"
                        />
                      </div>

                      <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-2xl flex items-center justify-between">
                        <div>
                          <label className="font-extrabold text-slate-705 block text-[10px] uppercase">
                            Enable Name Customization (Write on Cake)
                          </label>
                          <span className="text-[9px] text-slate-400 font-bold block">
                            Allow customers to enter a name to print/write in
                            checkout
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={newProdNameCustomization}
                          onChange={(e) =>
                            setNewProdNameCustomization(e.target.checked)
                          }
                          className="w-5 h-5 rounded border-slate-300 text-pink-600 focus:ring-pink-500 cursor-pointer"
                        />
                      </div>

                      <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-2xl flex items-center justify-between">
                        <div>
                          <label className="font-extrabold text-[#111827] block text-[10px] uppercase">
                            💖 Show in Personalised Best Sellers
                          </label>
                          <span className="text-[9px] text-slate-400 font-bold block">
                            Display in Personalised Best Sellers slider on
                            homepage
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={newProdIsPersonalisedBestSeller}
                          onChange={(e) =>
                            setNewProdIsPersonalisedBestSeller(e.target.checked)
                          }
                          className="w-5 h-5 rounded border-slate-300 text-pink-600 focus:ring-pink-500 cursor-pointer"
                        />
                      </div>

                      <div className="p-3 bg-rose-50/70 border border-rose-200/80 rounded-2xl flex items-center justify-between">
                        <div>
                          <label className="font-extrabold text-rose-900 block text-[10px] uppercase">
                            💖 Heart Shape Cake
                          </label>
                          <span className="text-[9px] text-rose-700 font-bold block">
                            Show this cake under Top Bar Cakes → Heart Shape Cakes
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={newProdCategories.includes("heart_shape")}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewProdCategories((prev) =>
                                prev.includes("heart_shape") ? prev : [...prev, "heart_shape"],
                              );
                              if (!newProdDefaultShape || newProdDefaultShape === "Round") {
                                setNewProdDefaultShape("Heart Shape");
                              }
                            } else {
                              setNewProdCategories((prev) =>
                                prev.filter((c) => c !== "heart_shape"),
                              );
                              if (newProdDefaultShape === "Heart Shape") {
                                setNewProdDefaultShape("");
                              }
                            }
                          }}
                          className="w-5 h-5 rounded border-rose-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                        />
                      </div>

                      {(newProdCategory === "cakes" ||
                        newProdCategories.includes("cakes") ||
                        newProdCategories.includes("heart_shape") ||
                        newProdCategories.includes("birthday_cakes") ||
                        newProdCategories.includes("anniversary_cakes")) && (
                        <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-2xl space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="font-extrabold text-slate-800 block text-[10px] uppercase">
                              🎂 Default Cake Shape (Shown in Image)
                            </label>
                            <span className="text-[9px] font-bold text-slate-400">
                              Auto = Round / Keyword
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => setNewProdDefaultShape("")}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                                !newProdDefaultShape
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                              }`}
                            >
                              Auto (Round)
                            </button>
                            {CAKE_SHAPES.map((shape) => (
                              <button
                                key={shape}
                                type="button"
                                onClick={() => setNewProdDefaultShape(shape)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                                  newProdDefaultShape === shape
                                    ? "bg-pink-600 text-white border-pink-600"
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-pink-50"
                                }`}
                              >
                                {shape}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="space-y-1.5 p-3.5 bg-slate-50 border border-slate-200/60 rounded-2xl">
                        <label className="font-extrabold text-slate-700 block mb-0.5">
                          Show in other categories too (Multi-select)
                        </label>
                        <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto pr-1">
                          {allPossibleSecondaryCategories.map((cat) => {
                            if (cat.id === newProdCategory) return null;
                            const isChecked = newProdCategories.includes(
                              cat.id,
                            );
                            return (
                              <label
                                key={cat.id}
                                className="flex items-center gap-2 cursor-pointer select-none p-1.5 hover:bg-slate-200/50 rounded-lg"
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    if (isChecked) {
                                      setNewProdCategories(
                                        newProdCategories.filter(
                                          (c) => c !== cat.id,
                                        ),
                                      );
                                    } else {
                                      setNewProdCategories([
                                        ...newProdCategories,
                                        cat.id,
                                      ]);
                                    }
                                  }}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                <span className="font-semibold text-slate-700 text-[10.5px]">
                                  {cat.name}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {(newProdCategory === "cakes" ||
                        newProdCategories.includes("cakes")) && (
                        <div className="border border-pink-100 bg-pink-50/20 rounded-2xl p-4 space-y-3 text-left">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-pink-950 font-black uppercase tracking-wider block">
                              🎂 Cake Weight Prices Grid (Optional)
                            </span>
                            <span className="text-[8px] bg-pink-100 text-pink-700 font-extrabold px-1.5 py-0.5 rounded tracking-widest block font-mono">
                              CUSTOM PRICE FOR EACH WEIGHT
                            </span>
                          </div>
                          <p className="text-[9.5px] text-slate-500 font-semibold leading-relaxed">
                            Specify individual custom prices for different
                            weights. If left blank, the app will auto-calculate
                            them using the base price multiplier!
                          </p>

                          <div className="grid grid-cols-2 gap-3 pt-1">
                            {Array.from(
                              new Set([
                                "0.5 Kg",
                                "1.0 Kg",
                                "1.5 Kg",
                                "2.0 Kg",
                                "2.5 Kg",
                                "3.0 Kg",
                                ...newProdCustomWeights,
                              ]),
                            ).map((wt) => {
                              const currentVal =
                                newProdWeightPrices[wt] !== undefined
                                  ? newProdWeightPrices[wt]
                                  : "";
                              return (
                                <div key={wt} className="space-y-1">
                                  <label className="text-[9px] text-slate-550 font-extrabold block uppercase tracking-wide">
                                    {wt} Price (₹)
                                  </label>
                                  <input
                                    type="number"
                                    placeholder="Auto-calculated"
                                    value={currentVal}
                                    onChange={(e) => {
                                      const val =
                                        e.target.value === ""
                                          ? undefined
                                          : parseFloat(e.target.value);
                                      const nextPrices = {
                                        ...newProdWeightPrices,
                                      };
                                      if (val === undefined) {
                                        delete nextPrices[wt];
                                      } else {
                                        nextPrices[wt] = val;
                                      }
                                      setNewProdWeightPrices(nextPrices);
                                    }}
                                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-black font-mono focus:ring-1 focus:ring-pink-500"
                                  />
                                </div>
                              );
                            })}
                          </div>

                          <div className="space-y-2 border-t border-pink-100/30 pt-3 mt-3">
                            <span className="text-[10px] text-pink-950 font-black uppercase tracking-wider block">
                              🎂 Visible Weight Options Config (Optional)
                            </span>
                            <p className="text-[9.5px] text-pink-800 font-semibold leading-none">
                              Select which weights will be shown. If empty, all
                              standard options (0.5 Kg to 3.0 Kg) will show.
                            </p>
                            <div className="flex flex-wrap gap-3 pt-1">
                              {Array.from(
                                new Set([
                                  "0.5 Kg",
                                  "1.0 Kg",
                                  "1.5 Kg",
                                  "2.0 Kg",
                                  "2.5 Kg",
                                  "3.0 Kg",
                                  ...newProdCustomWeights,
                                ]),
                              ).map((wt) => {
                                const isChecked =
                                  newProdAllowedWeights.includes(wt);
                                return (
                                  <label
                                    key={wt}
                                    className="flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => {
                                        if (isChecked) {
                                          setNewProdAllowedWeights(
                                            newProdAllowedWeights.filter(
                                              (w) => w !== wt,
                                            ),
                                          );
                                        } else {
                                          setNewProdAllowedWeights([
                                            ...newProdAllowedWeights,
                                            wt,
                                          ]);
                                        }
                                      }}
                                      className="rounded border-slate-300 text-pink-600 focus:ring-pink-500 w-3.5 h-3.5"
                                    />
                                    <span className="text-[10.5px] font-bold text-slate-700">
                                      {wt}
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>

                          <div className="space-y-1 pt-1">
                            <label className="text-[10px] text-slate-500 font-black uppercase tracking-wider block mb-1">
                              Add Custom Weight/Size (e.g. "4.0 Kg", "Tiered
                              5kg")
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                placeholder="..."
                                value={newCustomWeightInput}
                                onChange={(e) =>
                                  setNewCustomWeightInput(e.target.value)
                                }
                                className="flex-1 p-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    newCustomWeightInput.trim() &&
                                    !newProdCustomWeights.includes(
                                      newCustomWeightInput.trim(),
                                    )
                                  ) {
                                    setNewProdCustomWeights([
                                      ...newProdCustomWeights,
                                      newCustomWeightInput.trim(),
                                    ]);
                                    setNewCustomWeightInput("");
                                  }
                                }}
                                className="px-3 py-2 bg-pink-50 text-pink-700 font-bold text-xs rounded-lg hover:bg-pink-100"
                              >
                                Add
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="space-y-1">
                        <label className="font-extrabold text-slate-700 block">
                          Product Picture *
                        </label>
                        <div className="flex flex-col gap-2">
                          <input
                            id="admin-product-file"
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              if (e.target.files && e.target.files[0]) {
                                const file = e.target.files[0];
                                try {
                                  const base64 = await compressImageFile(
                                    file,
                                    800,
                                    0.6,
                                  );
                                  setNewProdImgUrl(base64);
                                } catch (err) {
                                  console.error(
                                    "Product image compression failed:",
                                    err,
                                  );
                                  notifyAdmin(
                                    "error",
                                    "Image upload failed. The photo might be too large or unsupported (HEIC). Please try another photo.",
                                  );
                                }
                              }
                            }}
                            className="text-xs text-slate-500 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer"
                          />
                          {newProdImgUrl && (
                            <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-white">
                              <img
                                src={newProdImgUrl}
                                className="w-full h-full object-cover"
                                alt="Uploaded preview"
                              />
                              <button
                                type="button"
                                onClick={() => setNewProdImgUrl("")}
                                className="absolute top-0.5 right-0.5 bg-red-500 text-white rounded-full p-0.5 cursor-pointer hover:bg-red-600"
                                aria-label="Remove image"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                          <input
                            type="text"
                            placeholder="Or paste web image URL instead"
                            value={
                              (newProdImgUrl || "").startsWith("data:")
                                ? ""
                                : newProdImgUrl || ""
                            }
                            onChange={(e) => setNewProdImgUrl(cleanImageUrl(e.target.value))}
                            className="w-full text-[10px] p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>

                        <div className="space-y-1 mt-3 flex flex-col gap-2">
                          <label className="font-extrabold text-slate-700 block text-xs">
                            Additional Gallery Images
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={async (e) => {
                              if (e.target.files && e.target.files.length > 0) {
                                try {
                                  const newBase64s = await Promise.all(
                                    Array.from(e.target.files).map(
                                      (file: any) =>
                                        compressImageFile(file, 800, 0.6),
                                    ),
                                  );
                                  setNewProdGalleryImages([
                                    ...newProdGalleryImages,
                                    ...newBase64s,
                                  ]);
                                } catch (err) {
                                  console.error("Gallery compress fail:", err);
                                }
                              }
                            }}
                            className="text-xs text-slate-500 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer"
                          />
                          {newProdGalleryImages &&
                            newProdGalleryImages.length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-1">
                                {newProdGalleryImages.map((img, idx) => (
                                  <div
                                    key={idx}
                                    className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200"
                                  >
                                    <img
                                      src={img}
                                      className="w-full h-full object-cover"
                                      alt="Gallery preview"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newImages = [
                                          ...newProdGalleryImages,
                                        ];
                                        newImages.splice(idx, 1);
                                        setNewProdGalleryImages(newImages);
                                      }}
                                      className="absolute top-0 right-0 bg-red-500 text-white w-4 h-4 flex items-center justify-center text-[8px]"
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          <input
                            type="text"
                            placeholder="Comma separated image URLs (optional)"
                            value={newProdGalleryUrls}
                            onChange={(e) =>
                              setNewProdGalleryUrls(e.target.value)
                            }
                            className="w-full text-[10px] p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-700 block text-[11px] uppercase tracking-wide">
                            About Product (Tab 1)
                          </label>
                          <textarea
                            placeholder="General information about the item..."
                            value={newProdAboutProduct}
                            onChange={(e) =>
                              setNewProdAboutProduct(e.target.value)
                            }
                            rows={2}
                            className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-700 block text-[11px] uppercase tracking-wide">
                            Delivery & Care (Tab 2)
                          </label>
                          <textarea
                            placeholder="Delivery info, handling instructions..."
                            value={newProdDeliveryCare}
                            onChange={(e) =>
                              setNewProdDeliveryCare(e.target.value)
                            }
                            rows={2}
                            className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-700 block text-[11px] uppercase tracking-wide">
                            Detailed Description (Tab 3)
                          </label>
                          <textarea
                            placeholder="E.g. Fresh milk butter premium quality chocolate garnish..."
                            value={newProdDescription}
                            onChange={(e) =>
                              setNewProdDescription(e.target.value)
                            }
                            rows={2}
                            className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="font-extrabold text-pink-600 block text-xs flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-pink-500"></span>
                          Admin Delivery/Checkout Note (Optional)
                        </label>
                        <textarea
                          placeholder="E.g. Prep time: 3 hours. Order by 4 PM for same-day delivery."
                          value={newProdAdminNote}
                          onChange={(e) => setNewProdAdminNote(e.target.value)}
                          rows={2}
                          className="w-full text-xs p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500 placeholder-slate-400 bg-pink-50/10 text-pink-900"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="font-extrabold text-slate-705 block text-[10px] uppercase">
                            Unique Delivery Fee (₹)
                          </label>
                          <input
                            type="number"
                            placeholder="Optional (e.g. 50)"
                            value={newProdDeliveryFee}
                            onChange={(e) =>
                              setNewProdDeliveryFee(e.target.value)
                            }
                            className="w-full text-xs p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                          />
                        </div>

                        <div className="flex flex-col justify-center items-center p-3 border border-slate-200 rounded-xl bg-slate-50 gap-2">
                          <div className="flex items-center gap-2">
                            <label className="font-extrabold text-slate-705 text-[10px] uppercase cursor-pointer">
                              2 Hours Delivery
                            </label>
                            <input
                              type="checkbox"
                              checked={newProdTwoHourDelivery}
                              onChange={(e) =>
                                setNewProdTwoHourDelivery(e.target.checked)
                              }
                              className="w-4 h-4 rounded border-slate-300 text-pink-600 focus:ring-pink-500 cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>

                      <label className="flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-amber-50/50 cursor-pointer select-none">
                        <div>
                          <span className="font-extrabold text-slate-800 text-[10.5px] uppercase block">
                            🚫 Hide from Website (Unlisted / Draft)
                          </span>
                          <span className="text-[9px] text-slate-500 font-semibold block">
                            Save in catalog without listing on storefront until ready
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={newProdIsHidden}
                          onChange={(e) =>
                            setNewProdIsHidden(e.target.checked)
                          }
                          className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                        />
                      </label>

                      <button
                        type="submit"
                        className="w-full py-3 px-4 bg-slate-900 hover:bg-black text-white font-black uppercase text-[10px] tracking-wider rounded-xl transition duration-150 cursor-pointer shadow-sm text-center flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" /> Add Item To Storefront
                      </button>
                    </form>
                  </div>

                  {/* Stock listings with pricing manager */}
                  <div className="lg:col-span-7 bg-white border border-slate-200 p-4.5 sm:p-5 rounded-2.5xl space-y-4">
                    <div className="flex flex-col gap-2.5 border-b border-slate-105 pb-3">
                      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
                        <h4 className="text-xs font-black uppercase text-slate-800 tracking-wider flex items-center gap-1.5">
                          <Database className="w-4 h-4 text-pink-600" />
                          Stock Catalog Database ({filteredCatalog.length})
                        </h4>
                        <div className="flex gap-2 w-full sm:w-auto">
                          <input
                            type="text"
                            placeholder="Search stock list..."
                            value={catalogSearch}
                            onChange={(e) => setCatalogSearch(e.target.value)}
                            className="p-2 px-3 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500 w-full sm:max-w-[180px]"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(
                          [
                            { id: "all", label: `All (${catalogVisibilityCounts.all})` },
                            { id: "visible", label: `Visible (${catalogVisibilityCounts.visible})` },
                            { id: "hidden", label: `Hidden (${catalogVisibilityCounts.hidden})` },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setCatalogVisibilityFilter(tab.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer ${
                              catalogVisibilityFilter === tab.id
                                ? tab.id === "hidden"
                                  ? "bg-amber-600 text-white"
                                  : "bg-slate-900 text-white"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Stock items scrolling container with beautiful visible scroll targets */}
                    <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                      {filteredCatalog.map((prod) => {
                        const isHiddenProd = isProductHiddenFlag(prod);
                        return (
                          <div
                            key={prod.id}
                            className={`p-3 border rounded-xl flex items-center justify-between gap-3 ${
                              isHiddenProd
                                ? "border-amber-200 bg-amber-50/40 opacity-85"
                                : "border-slate-100 bg-slate-50/50"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={prod.image}
                                alt={prod.name}
                                referrerPolicy="no-referrer"
                                className="w-10 h-10 rounded-lg object-cover object-center border border-slate-200 shrink-0"
                              />
                              <div className="min-w-0 text-left">
                                <h5
                                  className="text-xs font-bold text-slate-805 truncate"
                                  title={prod.name}
                                >
                                  {prod.name}
                                </h5>
                                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  <span className="text-[8.5px] bg-slate-100 text-slate-700 font-extrabold uppercase px-1.5 py-0.5 rounded block w-fit">
                                    {prod.category || "unlisted"}
                                  </span>
                                  {isHiddenProd && (
                                    <span className="text-[8.5px] bg-amber-100 text-amber-800 border border-amber-200 font-black uppercase px-1.5 py-0.5 rounded block w-fit">
                                      ○ Hidden
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono text-xs font-black text-slate-950 mr-1">
                                ₹{prod.price}
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  runAsyncSave(
                                    isHiddenProd
                                      ? `Listing "${prod.name}" on website...`
                                      : `Hiding "${prod.name}" from website...`,
                                    () =>
                                      onUpdateProduct({
                                        ...prod,
                                        isHidden: !isHiddenProd,
                                      }),
                                    isHiddenProd
                                      ? `"${prod.name}" is now visible on website!`
                                      : `"${prod.name}" is now hidden from website!`,
                                  )
                                }
                                className={`px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase transition cursor-pointer shrink-0 ${
                                  isHiddenProd
                                    ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                                    : "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
                                }`}
                                title={
                                  isHiddenProd
                                    ? "List this product on Website"
                                    : "Hide this product from Website"
                                }
                              >
                                {isHiddenProd ? "Show" : "Hide"}
                              </button>

                              <button
                                type="button"
                                onClick={() => setEditingProduct(prod)}
                                className="p-1 px-1.5 border border-indigo-100 text-indigo-650 hover:bg-indigo-50/60 rounded-lg transition duration-150 cursor-pointer text-[10px] font-black uppercase flex items-center gap-1 shrink-0"
                                title="Full Edit Database Config"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> Full Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmModal({
                                    isOpen: true,
                                    title: "Delete Product",
                                    message: `Are you absolutely sure you want to delete "${prod.name}" from the storefront database?`,
                                    onConfirm: () => onDeleteProduct(prod.id),
                                  });
                                }}
                                className="p-1.5 border border-red-105 text-red-500 hover:bg-red-50 hover:text-red-650 rounded-lg transition-colors cursor-pointer"
                                title="Delete Product"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: AUDIT PURCHASE REGISTER */}
              {activeTab === "purchases" && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-tight">
                      Transactional Customer Register
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      Archived register history of verified customer checkouts.
                      Keep track of payouts and daily margins.
                    </p>
                  </div>

                  {/* Interactive responsive grid replacement over HTML tables for absolute mobile dream scrolling */}
                  <div className="bg-white border border-slate-200 rounded-2.5xl overflow-hidden shadow-xs">
                    {/* Header line */}
                    <div className="hidden md:grid md:grid-cols-5 bg-slate-900 text-white text-[9px] font-black uppercase tracking-wider py-4.5 px-5">
                      <span>Order ID</span>
                      <span>Recipient Name</span>
                      <span>Date Ordered</span>
                      <span>Delivery Address</span>
                      <span className="text-right">Settled Amount</span>
                    </div>

                    <div className="divide-y divide-slate-105">
                      {displayedPurchases.length === 0 ? (
                        <div className="py-8 text-center text-slate-400 font-mono text-[10.5px]">
                          No registered invoice logs present matching the
                          criteria.
                        </div>
                      ) : (
                        displayedPurchases.map((order) => {
                          const isSearchResult =
                            appliedOrderSearch.trim() &&
                            order.id
                              .toLowerCase()
                              .includes(
                                appliedOrderSearch.trim().toLowerCase(),
                              );
                          return (
                            <div
                              key={order.id}
                              className={`grid grid-cols-1 md:grid-cols-5 p-4.5 items-center gap-2 md:gap-0 transition-all duration-300 ${
                                isSearchResult
                                  ? "bg-pink-50/75 hover:bg-pink-100/80 font-bold border-l-4 border-l-pink-600"
                                  : "hover:bg-slate-50/70 bg-white"
                              }`}
                            >
                              <div className="flex justify-between md:block">
                                <span className="md:hidden text-[9px] text-slate-400 uppercase font-black">
                                  Order ID
                                </span>
                                <span
                                  className={`font-mono font-black text-[12px] tracking-wider ${isSearchResult ? "text-pink-700" : "text-slate-900"}`}
                                >
                                  {order.id}
                                </span>
                              </div>

                              <div className="flex justify-between md:block">
                                <span className="md:hidden text-[9px] text-slate-400 uppercase font-black">
                                  Recipient
                                </span>
                                <div className="text-left font-extrabold text-slate-850">
                                  {order.recipientName}
                                  <span className="block font-mono text-[9px] text-slate-450 mt-0.5 font-bold">
                                    ({order.recipientPhone})
                                  </span>
                                </div>
                              </div>

                              <div className="flex justify-between md:block">
                                <span className="md:hidden text-[9px] text-slate-400 uppercase font-black">
                                  Settled Date
                                </span>
                                <div>
                                  <span className="text-slate-505 font-bold block text-left">
                                    {order.date}
                                  </span>
                                  {order.deliveryDate && (
                                    <div className="flex flex-col gap-1 mt-1 font-sans">
                                      <span className="bg-pink-50 text-pink-700 border border-pink-100 text-[9px] font-black uppercase px-2 py-0.5 rounded-md inline-block w-fit">
                                        📅 {order.deliveryDate}
                                      </span>
                                      {order.deliveryTimeSlot && (
                                        <span className="bg-violet-50 text-violet-700 border border-violet-100 text-[9px] font-black uppercase px-2 py-0.5 rounded-md inline-block w-fit">
                                          🕒 {order.deliveryTimeSlot}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="flex justify-between md:block">
                                <span className="md:hidden text-[9px] text-slate-400 uppercase font-black">
                                  Destination
                                </span>
                                <span
                                  className="text-slate-500 font-bold max-w-[220px] truncate block text-left"
                                  title={order.streetAddress}
                                >
                                  {order.streetAddress}
                                </span>
                              </div>

                              <div className="flex justify-between md:block text-right">
                                <span className="md:hidden text-[9px] text-slate-400 uppercase font-black">
                                  Settled Amount
                                </span>
                                <div>
                                  <span className="text-sm font-black text-pink-600 font-mono tracking-wider block">
                                    ₹{order.total}
                                  </span>
                                  {Number(order.discountAmount || 0) > 0 && (
                                    <span className="text-[9px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded inline-block mt-0.5">
                                      -₹{order.discountAmount} {order.couponCode ? `(${order.couponCode})` : "OFF"}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: ENTERPRISE COUPON ROOM */}
              {activeTab === "coupons" && (
                <div className="space-y-4 text-left">
                  <div className="space-y-1">
                    <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-tight">
                      Enterprise Coupon Room
                    </h3>
                    <p className="text-[10px] text-slate-500">
                      Create, delete, and configure active promotional discount
                      vouchers that synchronize live across all client screens.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* Add new coupon module */}
                    <div className="lg:col-span-5 bg-white border border-slate-200 p-4.5 sm:p-5 rounded-2.5xl space-y-3 shadow-xs">
                      <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                        <Tag className="w-4 h-4 text-pink-650" />
                        <h4 className="text-[10.5px] font-black uppercase text-slate-800 tracking-wider">
                          Create Promo Coupon
                        </h4>
                      </div>

                      <form
                        onSubmit={handleCreateCouponSubmit}
                        className="space-y-3 text-xs"
                      >
                        <div>
                          <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                            Coupon Code
                          </label>
                          <input
                            type="text"
                            placeholder="E.g. ROCX200"
                            value={newCouponCode}
                            onChange={(e) =>
                              setNewCouponCode(e.target.value.toUpperCase())
                            }
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold uppercase font-mono text-xs focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                              Discount Type
                            </label>
                            <select
                              value={newCouponType}
                              onChange={(e) =>
                                setNewCouponType(
                                  e.target.value as "percentage" | "flat",
                                )
                              }
                              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:outline-none"
                            >
                              <option value="flat">Fixed Payout (₹)</option>
                              <option value="percentage">Percentage (%)</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                              Discount Value
                            </label>
                            <input
                              type="number"
                              placeholder="E.g. 15"
                              value={newCouponValue}
                              onChange={(e) =>
                                setNewCouponValue(e.target.value)
                              }
                              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-black font-mono text-xs focus:outline-none focus:ring-1 focus:ring-pink-500"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                            Minimum Order Amount (₹) - Optional
                          </label>
                          <input
                            type="number"
                            placeholder="E.g. 500 (Optional)"
                            value={newCouponMinOrder}
                            onChange={(e) =>
                              setNewCouponMinOrder(e.target.value)
                            }
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-black font-mono text-xs focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                            Coupon Description
                          </label>
                          <textarea
                            placeholder="Write a sweet banner desc like 'Flat ₹150 off on customized premium order values'"
                            value={newCouponDesc}
                            onChange={(e) => setNewCouponDesc(e.target.value)}
                            rows={2}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-xs focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                        </div>

                        <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                          <div className="space-y-0.5">
                            <span className="text-[10px] font-extrabold text-slate-800 uppercase block">
                              Show in Cart Popup?
                            </span>
                            <span className="text-[8px] font-semibold text-slate-400 block uppercase">
                              Whether to feature this in the user's available
                              offers strip
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setNewCouponShowInCart(!newCouponShowInCart)
                            }
                            className={`w-9 h-5 rounded-full p-0.5 transition-colors focus:outline-none ${
                              newCouponShowInCart
                                ? "bg-pink-600"
                                : "bg-slate-350"
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                                newCouponShowInCart
                                  ? "translate-x-4"
                                  : "translate-x-0"
                              }`}
                            />
                          </button>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-3 bg-slate-900 hover:bg-black text-white font-black uppercase text-[10px] tracking-wider rounded-xl transition duration-150 cursor-pointer shadow-sm text-center flex items-center justify-center gap-1.5"
                        >
                          <Ticket className="w-4 h-4" /> Activate Coupon Code
                        </button>
                      </form>
                    </div>

                    {/* Active coupons storefront register */}
                    <div className="lg:col-span-7 bg-white border border-slate-200 p-4.5 sm:p-5 rounded-2.5xl space-y-3 shadow-xs">
                      <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                        <Ticket className="w-4 h-4 text-pink-600" />
                        <h4 className="text-[10.5px] font-black uppercase text-slate-800 tracking-wider">
                          Active Promo Codes ({coupons.length})
                        </h4>
                      </div>

                      <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                        {coupons.length === 0 ? (
                          <div className="py-8 text-center text-slate-400 font-mono text-[10.5px]">
                            No promotional coupon codes present. Use the panel
                            on the left to activate one!
                          </div>
                        ) : (
                          coupons.map((coup) => (
                            <div
                              key={coup.code}
                              className="p-3 border border-slate-105 rounded-xl bg-slate-50/50 flex items-center justify-between gap-3 text-xs"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="bg-slate-900 text-white font-mono text-[9px] font-black tracking-widest py-0.5 px-2 rounded uppercase leading-none">
                                    {coup.code}
                                  </span>
                                  <span className="font-extrabold text-slate-850">
                                    {coup.discountType === "flat"
                                      ? `Flat ₹${coup.discountValue} Off`
                                      : `${coup.discountValue}% Off`}
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-450 font-semibold mt-1">
                                  {coup.description ||
                                    `Applicable storefront discount voucher.`}
                                  {coup.minOrderAmount && (
                                    <span className="block text-[9.5px] text-slate-400 font-extrabold mt-0.5 font-mono">
                                      * Min order threshold required: ₹
                                      {coup.minOrderAmount}
                                    </span>
                                  )}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (onUpdateCoupon) {
                                      onUpdateCoupon({
                                        ...coup,
                                        showInCart:
                                          coup.showInCart === false
                                            ? true
                                            : false,
                                      });
                                    }
                                  }}
                                  className={`px-2 py-1 rounded-lg border text-[9px] font-black uppercase transition shrink-0 flex items-center gap-1 cursor-pointer select-none ${
                                    coup.showInCart !== false
                                      ? "bg-emerald-50 border-emerald-150 text-emerald-700 hover:bg-emerald-100"
                                      : "bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-150"
                                  }`}
                                  title={
                                    coup.showInCart !== false
                                      ? "Click to hide from Cart available list"
                                      : "Click to show in Cart available list"
                                  }
                                >
                                  {coup.showInCart !== false
                                    ? "👁️ Shown"
                                    : "🙈 Hidden"}
                                </button>

                                <button
                                  onClick={() => {
                                    setConfirmModal({
                                      isOpen: true,
                                      title: "Delete Coupon",
                                      message: `Do you want to permanently delete code "${coup.code}"?`,
                                      onConfirm: () =>
                                        onDeleteCoupon(coup.code),
                                    });
                                  }}
                                  className="p-1 px-1.5 border border-red-100 text-red-500 hover:bg-red-50 rounded-lg transition"
                                  title="Delete Coupon"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: CATEGORIES CONTROL PANEL */}
              {activeTab === "categories" && (
                <div className="space-y-4 text-left">
                  <div className="space-y-1">
                    <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-tight">
                      Enterprise Category Manager
                    </h3>
                    <p className="text-[10px] text-slate-500">
                      Create, customize, and remove cake/gift catalog groupings
                      instantly. Newly updated entries are propagated across
                      client menus.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* Add new category form */}
                    <div className="lg:col-span-5 bg-white border border-slate-200 p-4.5 sm:p-5 rounded-2.5xl space-y-3 shadow-xs">
                      <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                        <Layers className="w-4 h-4 text-pink-600" />
                        <h4 className="text-[10.5px] font-black uppercase text-slate-800 tracking-wider">
                          Create Custom Category
                        </h4>
                      </div>

                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!newCatName.trim()) return;
                          const generatedId =
                            newCatId.trim() ||
                            newCatName
                              .toLowerCase()
                              .replace(/[^a-z0-9_]+/g, "_");
                          const rank = newCatOrder.trim()
                            ? Number(newCatOrder)
                            : categories.length + 1;
                          const ok = await runAsyncSave(
                            `Saving category "${newCatName.trim()}"...`,
                            () =>
                              onAddCategory({
                                id: generatedId,
                                name: newCatName.trim(),
                                image: cleanImageUrl(newCatImgUrl.trim()),
                                displayOrder: rank,
                                addonProductIds: newCatAddonIds,
                                isVisible: true,
                                hidden: false,
                                showInGrid: newCatShowInGrid,
                              }),
                            `Category "${newCatName.trim()}" saved permanently in Firebase!`,
                          );
                          if (!ok) return;
                          setNewCatName("");
                          setNewCatImgUrl("");
                          setNewCatId("");
                          setNewCatOrder("");
                          setNewCatAddonIds([]);
                          setNewCatShowInGrid(true);
                        }}
                        className="space-y-3 text-xs"
                      >
                        <div>
                          <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                            Category Name *
                          </label>
                          <input
                            type="text"
                            placeholder="E.g. Chocolates, Father's Day, Anniversary"
                            value={newCatName}
                            onChange={(e) => setNewCatName(e.target.value)}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:ring-1 focus:ring-pink-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                            Category Display ID (Optional)
                          </label>
                          <input
                            type="text"
                            placeholder="E.g. custom_chocolates (autogenerated if empty)"
                            value={newCatId}
                            onChange={(e) =>
                              setNewCatId(
                                e.target.value
                                  .toLowerCase()
                                  .replace(/[^a-z0-9_]+/g, ""),
                              )
                            }
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                            Display/Serial Rank (Optional)
                          </label>
                          <input
                            type="number"
                            placeholder={`E.g. ${categories.length + 1} (Lower rolls first)`}
                            value={newCatOrder}
                            onChange={(e) => setNewCatOrder(e.target.value)}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 font-bold"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                            Display Cover Image
                          </label>
                          <input
                            type="text"
                            placeholder="Paste CDN image link or Unsplash URL"
                            value={newCatImgUrl}
                            onChange={(e) => setNewCatImgUrl(e.target.value)}
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 font-mono"
                          />
                          <div className="flex items-center gap-2 pt-0.5">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                if (e.target.files && e.target.files[0]) {
                                  const file = e.target.files[0];
                                  try {
                                    const base64 = await compressImageFile(
                                      file,
                                      800,
                                      0.6,
                                    );
                                    setNewCatImgUrl(base64);
                                  } catch (err) {
                                    console.error(
                                      "Category image upload failed:",
                                      err,
                                    );
                                    notifyAdmin(
                                      "error",
                                      "Image upload failed. The photo might be too large or unsupported (HEIC). Please try another photo.",
                                    );
                                  }
                                }
                              }}
                              className="text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9.5px] file:font-black file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer max-w-full"
                            />
                            {newCatImgUrl && (
                              <img
                                src={newCatImgUrl}
                                className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                                alt="Preview"
                              />
                            )}
                          </div>
                        </div>

                        <div className="border border-slate-100 bg-slate-50/55 rounded-2xl p-3.5 space-y-2 text-left">
                          <span className="text-[9px] text-slate-850 font-black uppercase tracking-wider block">
                            🎁 Recommend Category Add-ons (Optional)
                          </span>
                          <p className="text-[8.5px] text-slate-500 font-semibold leading-relaxed">
                            Select specific accessories to recommend with
                            products in this category. If none are selected,
                            accessories default to show.
                          </p>
                          <div className="grid grid-cols-1 gap-2 pt-1">
                            {liveAccessories.map((addon) => {
                              const isChecked = newCatAddonIds.includes(
                                addon.id,
                              );
                              return (
                                <label
                                  key={addon.id}
                                  className="flex items-center gap-1.5 cursor-pointer select-none"
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {
                                      if (isChecked) {
                                        setNewCatAddonIds(
                                          newCatAddonIds.filter(
                                            (id) => id !== addon.id,
                                          ),
                                        );
                                      } else {
                                        setNewCatAddonIds([
                                          ...newCatAddonIds,
                                          addon.id,
                                        ]);
                                      }
                                    }}
                                    className="rounded border-slate-300 text-pink-600 focus:ring-pink-500 w-3.5 h-3.5"
                                  />
                                  <span
                                    className="text-[10px] font-semibold text-slate-700 truncate"
                                    title={addon.name}
                                  >
                                    {addon.name}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>

                        <label className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer select-none">
                          <div>
                            <span className="text-[10.5px] font-black text-slate-800 block">
                              Show in Front Category Grid
                            </span>
                            <span className="text-[9px] text-slate-500 font-semibold">
                              Include in top 8 Explore Categories circles
                            </span>
                          </div>
                          <input
                            type="checkbox"
                            checked={newCatShowInGrid}
                            onChange={(e) => setNewCatShowInGrid(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-pink-600 focus:ring-pink-500"
                          />
                        </label>

                        <button
                          type="submit"
                          className="w-full py-3 bg-slate-900 hover:bg-black text-white font-black uppercase text-[10px] tracking-wider rounded-xl transition duration-150 cursor-pointer shadow-sm text-center flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" /> Add Dynamic Category
                        </button>
                      </form>
                    </div>

                    {/* Active categories directory */}
                    <div className="lg:col-span-7 bg-white border border-slate-200 p-4.5 sm:p-5 rounded-2.5xl space-y-3 shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                        <div className="flex items-center gap-2">
                          <Layers className="w-4 h-4 text-pink-600" />
                          <h4 className="text-[10.5px] font-black uppercase text-slate-800 tracking-wider">
                            Active Category Directories ({categories?.length || 0}
                            )
                          </h4>
                        </div>
                        <span className="text-[9px] font-bold text-slate-500">
                          Top 8 Visible + Front Grid ON items appear on Home Front Grid
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[450px] overflow-y-auto pr-1">
                        {!categories || categories.length === 0 ? (
                          <div className="col-span-2 py-8 text-center text-slate-400 font-mono text-[10.5px]">
                            No category directory loaded yet. Run creator to
                            configure active indices.
                          </div>
                        ) : (
                          (() => {
                            const frontGridRankMap = new Map<string, number>();
                            categories
                              .filter((c) => {
                                const lf = CATEGORY_TO_SECTION_FLAG[c.id];
                                const secOff = Boolean(
                                  lf && localConfig && localConfig[lf] === false,
                                );
                                return (
                                  c.isVisible !== false &&
                                  c.hidden !== true &&
                                  !secOff &&
                                  c.showInGrid !== false
                                );
                              })
                              .slice(0, 8)
                              .forEach((c, i) => frontGridRankMap.set(c.id, i + 1));
                            return categories.map((cat) => {
                            const isEditing = editingCatId === cat.id;
                            if (isEditing) {
                              return (
                                <div
                                  key={cat.id}
                                  className="col-span-1 sm:col-span-2 p-4 border-2 border-pink-500 rounded-xl bg-pink-50/20 space-y-3 text-xs"
                                >
                                  <div className="flex items-center justify-between border-b border-pink-100 pb-1.5">
                                    <span className="font-extrabold text-pink-700 tracking-wide uppercase text-[10px]">
                                      Editing: {cat.id}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setEditingCatId(null)}
                                      className="p-1 hover:bg-pink-105 rounded text-slate-400 hover:text-slate-600"
                                      title="Cancel"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  <div className="space-y-2">
                                    <div>
                                      <label className="text-[9px] text-slate-400 font-extrabold uppercase block mb-0.5 font-sans">
                                        Category Name
                                      </label>
                                      <input
                                        type="text"
                                        value={editingCatName}
                                        onChange={(e) =>
                                          setEditingCatName(e.target.value)
                                        }
                                        className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold text-xs focus:outline-none focus:ring-1 focus:ring-pink-500"
                                        required
                                      />
                                    </div>

                                    <div>
                                      <label className="text-[9px] text-slate-400 font-extrabold uppercase block mb-0.5 font-sans">
                                        Serial Display Order / Sequence
                                      </label>
                                      <input
                                        type="number"
                                        value={editingCatOrder}
                                        onChange={(e) =>
                                          setEditingCatOrder(
                                            Number(e.target.value),
                                          )
                                        }
                                        className="w-full p-2 bg-white border border-slate-200 rounded-lg font-bold text-xs focus:outline-none focus:ring-1 focus:ring-pink-500"
                                        required
                                      />
                                    </div>

                                    <div className="space-y-1.5">
                                      <label className="text-[9px] text-slate-400 font-extrabold uppercase block font-sans">
                                        Cover Image URL
                                      </label>
                                      <input
                                        type="text"
                                        value={editingCatImgUrl}
                                        onChange={(e) =>
                                          setEditingCatImgUrl(e.target.value)
                                        }
                                        className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 font-mono"
                                      />
                                      <div className="flex items-center gap-2 pt-0.5">
                                        <input
                                          type="file"
                                          accept="image/*"
                                          onChange={async (e) => {
                                            if (
                                              e.target.files &&
                                              e.target.files[0]
                                            ) {
                                              const file = e.target.files[0];
                                              try {
                                                const base64 =
                                                  await compressImageFile(
                                                    file,
                                                    800,
                                                    0.6,
                                                  );
                                                setEditingCatImgUrl(base64);
                                              } catch (err) {
                                                console.error(
                                                  "Editing category image upload failed:",
                                                  err,
                                                );
                                                notifyAdmin(
                                                  "error",
                                                  "Image upload failed. The photo might be too large or unsupported (HEIC). Please try another photo.",
                                                );
                                              }
                                            }
                                          }}
                                          className="text-xs text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-[9px] file:font-black file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer max-w-full"
                                        />
                                        {editingCatImgUrl && (
                                          <img
                                            src={editingCatImgUrl}
                                            className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                                            alt="Preview"
                                          />
                                        )}
                                      </div>
                                    </div>

                                    <div className="border border-slate-100 bg-white rounded-xl p-3.5 space-y-2 text-left">
                                      <span className="text-[9px] text-slate-850 font-black uppercase tracking-wider block">
                                        🎁 Recommend Category Add-ons (Optional)
                                      </span>
                                      <div className="grid grid-cols-1 gap-1.5 pt-1">
                                        {liveAccessories.map((addon) => {
                                          const isChecked =
                                            editingCatAddonIds.includes(
                                              addon.id,
                                            );
                                          return (
                                            <label
                                              key={addon.id}
                                              className="flex items-center gap-1.5 cursor-pointer select-none"
                                            >
                                              <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={() => {
                                                  if (isChecked) {
                                                    setEditingCatAddonIds(
                                                      editingCatAddonIds.filter(
                                                        (id) => id !== addon.id,
                                                      ),
                                                    );
                                                  } else {
                                                    setEditingCatAddonIds([
                                                      ...editingCatAddonIds,
                                                      addon.id,
                                                    ]);
                                                  }
                                                }}
                                                className="rounded border-slate-300 text-pink-600 focus:ring-pink-500 w-3.5 h-3.5"
                                              />
                                              <span
                                                className="text-[10px] font-semibold text-slate-705 truncate"
                                                title={addon.name}
                                              >
                                                {addon.name}
                                              </span>
                                            </label>
                                          );
                                        })}
                                      </div>
                                    </div>
                                    <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer select-none">
                                      <div>
                                        <span className="text-[10px] font-black text-slate-800 block">
                                          Show in Front Category Grid
                                        </span>
                                        <span className="text-[8.5px] text-slate-500 font-semibold">
                                          Include in top 8 Explore Categories circles
                                        </span>
                                      </div>
                                      <input
                                        type="checkbox"
                                        checked={editingCatShowInGrid}
                                        onChange={(e) =>
                                          setEditingCatShowInGrid(e.target.checked)
                                        }
                                        className="w-4 h-4 rounded border-slate-300 text-pink-600 focus:ring-pink-500"
                                      />
                                    </label>
                                  </div>

                                  <div className="flex justify-end gap-2 pt-1 font-sans">
                                    <button
                                      type="button"
                                      onClick={() => setEditingCatId(null)}
                                      className="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-600 font-black uppercase text-[9px] tracking-wider rounded-lg transition"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        if (!editingCatName.trim()) return;
                                        if (onUpdateCategory) {
                                          const ok = await runAsyncSave(
                                            `Saving category "${editingCatName.trim()}"...`,
                                            () =>
                                              onUpdateCategory({
                                                ...cat,
                                                id: cat.id,
                                                name: editingCatName.trim(),
                                                image:
                                                  cleanImageUrl(editingCatImgUrl.trim()) ||
                                                  "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=300&q=80",
                                                displayOrder:
                                                  Number(editingCatOrder),
                                                addonProductIds: editingCatAddonIds,
                                                showInGrid: editingCatShowInGrid,
                                              }),
                                            `Category "${editingCatName.trim()}" saved in Firebase!`,
                                          );
                                          if (ok) setEditingCatId(null);
                                        } else {
                                          setEditingCatId(null);
                                        }
                                      }}
                                      className="px-4 py-1.5 bg-pink-600 hover:bg-pink-700 text-white font-black uppercase text-[9px] tracking-wider rounded-lg transition flex items-center gap-1 shrink-0"
                                    >
                                      <Check className="w-3 h-3" /> Save Changes
                                    </button>
                                  </div>
                                </div>
                              );
                            }

                            const index = categories.findIndex(
                              (c) => c.id === cat.id,
                            );
                            const hasPrevious = index > 0;
                            const hasNext = index < categories.length - 1;

                            const handleMoveUp = () => {
                              if (!hasPrevious) return;
                              const prevCat = categories[index - 1];
                              const nextList = categories.map((c, idx) => {
                                let order = idx + 1;
                                if (idx === index) order = index;
                                if (idx === index - 1) order = index + 1;
                                return { ...c, displayOrder: order };
                              });
                              const updatedCurrent = nextList.find(
                                (c) => c.id === cat.id,
                              );
                              const updatedPrev = nextList.find(
                                (c) => c.id === prevCat.id,
                              );
                              if (
                                updatedCurrent &&
                                updatedPrev &&
                                onUpdateCategory
                              ) {
                                void runAsyncSave(
                                  `Reordering "${cat.name}"...`,
                                  () => onUpdateCategory([updatedCurrent, updatedPrev]),
                                  `Category order saved permanently!`,
                                );
                              }
                            };

                            const handleMoveDown = () => {
                              if (!hasNext) return;
                              const nextCat = categories[index + 1];
                              const nextList = categories.map((c, idx) => {
                                let order = idx + 1;
                                if (idx === index) order = index + 2;
                                if (idx === index + 1) order = index + 1;
                                return { ...c, displayOrder: order };
                              });
                              const updatedCurrent = nextList.find(
                                (c) => c.id === cat.id,
                              );
                              const updatedNext = nextList.find(
                                (c) => c.id === nextCat.id,
                              );
                              if (
                                updatedCurrent &&
                                updatedNext &&
                                onUpdateCategory
                              ) {
                                void runAsyncSave(
                                  `Reordering "${cat.name}"...`,
                                  () => onUpdateCategory([updatedCurrent, updatedNext]),
                                  `Category order saved permanently!`,
                                );
                              }
                            };

                            return (
                              <div
                                key={cat.id}
                                className="p-3 border border-slate-200 rounded-xl bg-slate-50/55 flex items-center justify-between gap-3 text-xs"
                              >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <div className="flex flex-col items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={handleMoveUp}
                                      disabled={!hasPrevious}
                                      className={`p-0.5 rounded hover:bg-slate-200 text-slate-600 active:scale-95 transition ${!hasPrevious ? "opacity-25 cursor-not-allowed" : "cursor-pointer"}`}
                                      title="Move Category Up/Earlier"
                                    >
                                      <ChevronUp className="w-4 h-4" />
                                    </button>
                                    <span
                                      className="text-[9px] font-black w-5 h-5 flex items-center justify-center bg-slate-200 text-slate-800 rounded-full select-none"
                                      title={`Display Index sequence: #${cat.displayOrder ?? index + 1}`}
                                    >
                                      {cat.displayOrder ?? index + 1}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={handleMoveDown}
                                      disabled={!hasNext}
                                      className={`p-0.5 rounded hover:bg-slate-200 text-slate-600 active:scale-95 transition ${!hasNext ? "opacity-25 cursor-not-allowed" : "cursor-pointer"}`}
                                      title="Move Category Down/Later"
                                    >
                                      <ChevronDown className="w-4 h-4" />
                                    </button>
                                  </div>

                                  <img
                                    src={cat.image}
                                    alt={cat.name}
                                    className="w-10 h-10 object-cover rounded-lg border border-slate-200 bg-white shrink-0"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).src =
                                        "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=300&q=80";
                                    }}
                                  />
                                  <div className="min-w-0 flex-1 text-left">
                                    <h5 className="font-extrabold text-slate-800 leading-tight truncate">
                                      {cat.name}
                                    </h5>
                                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                      <span className="text-[9px] font-mono text-slate-400 bg-slate-100 px-1 py-0.5 rounded uppercase inline-block">
                                        ID: {cat.id}
                                      </span>
                                      {(() => {
                                        const linkedFlag = CATEGORY_TO_SECTION_FLAG[cat.id];
                                        const isSectionHidden = Boolean(
                                          linkedFlag &&
                                            localConfig &&
                                            localConfig[linkedFlag] === false,
                                        );
                                        const isCatVisible =
                                          cat.isVisible !== false &&
                                          cat.hidden !== true &&
                                          !isSectionHidden;
                                        const isInFrontGrid = cat.showInGrid !== false;
                                        const frontRank = frontGridRankMap.get(cat.id);
                                        return (
                                          <>
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                const nextVisible = !isCatVisible;
                                                await runAsyncSave(
                                                  nextVisible
                                                    ? `Showing category "${cat.name}"...`
                                                    : `Hiding category "${cat.name}"...`,
                                                  async () => {
                                                    if (onUpdateCategory) {
                                                      await onUpdateCategory({
                                                        ...cat,
                                                        isVisible: nextVisible,
                                                        hidden: !nextVisible,
                                                      });
                                                    }
                                                    if (linkedFlag && isStoreConfigLoaded && localConfig && onUpdateStoreConfig) {
                                                      const syncedCfg = {
                                                        ...localConfig,
                                                        [linkedFlag]: nextVisible,
                                                      };
                                                      setRawLocalConfig(syncedCfg);
                                                      isLocalConfigDirtyRef.current = false;
                                                      setHasUnsavedConfig(false);
                                                      await onUpdateStoreConfig(syncedCfg);
                                                    }
                                                  },
                                                  nextVisible
                                                    ? `Category "${cat.name}" is now visible!`
                                                    : `Category "${cat.name}" is now hidden across the website!`,
                                                );
                                              }}
                                              className={`px-1.5 py-0.5 text-[8.5px] font-black rounded uppercase tracking-wider transition cursor-pointer ${
                                                isCatVisible
                                                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 border border-emerald-200"
                                                  : "bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200"
                                              }`}
                                              title={
                                                isCatVisible
                                                  ? "Click to set category as hidden"
                                                  : "Click to set category as visible"
                                              }
                                            >
                                              {isCatVisible
                                                ? "● Visible"
                                                : "○ Hidden"}
                                            </button>
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                const nextShowInGrid = !isInFrontGrid;
                                                await runAsyncSave(
                                                  nextShowInGrid
                                                    ? `Adding "${cat.name}" to Front Grid...`
                                                    : `Removing "${cat.name}" from Front Grid...`,
                                                  async () => {
                                                    if (onUpdateCategory) {
                                                      await onUpdateCategory({
                                                        ...cat,
                                                        showInGrid: nextShowInGrid,
                                                      });
                                                    }
                                                  },
                                                  nextShowInGrid
                                                    ? `"${cat.name}" added to Front Category Grid!`
                                                    : `"${cat.name}" removed from Front Category Grid!`,
                                                );
                                              }}
                                              className={`px-1.5 py-0.5 text-[8.5px] font-black rounded uppercase tracking-wider transition cursor-pointer ${
                                                isInFrontGrid
                                                  ? frontRank
                                                    ? "bg-pink-50 text-pink-700 hover:bg-pink-100 border border-pink-200"
                                                    : "bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200"
                                                  : "bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200"
                                              }`}
                                              title={
                                                isInFrontGrid
                                                  ? frontRank
                                                    ? `Shown at slot #${frontRank} in Front Category Grid (click to turn OFF)`
                                                    : "Front Grid is ON (not in top 8 slots because of Serial Rank or Hidden status)"
                                                  : "Hidden from Front Category Grid (click to turn ON)"
                                              }
                                            >
                                              {isInFrontGrid
                                                ? frontRank
                                                  ? `★ Front #${frontRank}`
                                                  : "★ Front Grid: ON"
                                                : "○ Front Grid: OFF"}
                                            </button>
                                          </>
                                        );
                                      })()}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={() => {
                                      setEditingCatId(cat.id);
                                      setEditingCatName(cat.name);
                                      setEditingCatImgUrl(cat.image);
                                      setEditingCatOrder(
                                        cat.displayOrder ?? index + 1,
                                      );
                                      setEditingCatAddonIds(
                                        cat.addonProductIds || [],
                                      );
                                      setEditingCatShowInGrid(
                                        cat.showInGrid !== false,
                                      );
                                    }}
                                    className="p-1.5 border border-slate-200 hover:bg-slate-200/50 text-slate-500 rounded-lg transition"
                                    title="Edit Category"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  {(() => {
                                    const linkedFlag = CATEGORY_TO_SECTION_FLAG[cat.id];
                                    const isSectionHidden = Boolean(
                                      linkedFlag &&
                                        localConfig &&
                                        localConfig[linkedFlag] === false,
                                    );
                                    const isCatVisible =
                                      cat.isVisible !== false &&
                                      cat.hidden !== true &&
                                      !isSectionHidden;
                                    return (
                                      <button
                                        onClick={async () => {
                                          const nextVisible = !isCatVisible;
                                          await runAsyncSave(
                                            nextVisible
                                              ? `Showing category "${cat.name}"...`
                                              : `Hiding category "${cat.name}"...`,
                                            async () => {
                                              if (onUpdateCategory) {
                                                await onUpdateCategory({
                                                  ...cat,
                                                  isVisible: nextVisible,
                                                  hidden: !nextVisible,
                                                });
                                              }
                                              if (linkedFlag && isStoreConfigLoaded && localConfig && onUpdateStoreConfig) {
                                                const syncedCfg = {
                                                  ...localConfig,
                                                  [linkedFlag]: nextVisible,
                                                };
                                                setRawLocalConfig(syncedCfg);
                                                isLocalConfigDirtyRef.current = false;
                                                setHasUnsavedConfig(false);
                                                await onUpdateStoreConfig(syncedCfg);
                                              }
                                            },
                                            nextVisible
                                              ? `Category "${cat.name}" is now visible!`
                                              : `Category "${cat.name}" is now hidden across the website!`,
                                          );
                                        }}
                                        className={`p-1.5 border rounded-lg transition ${!isCatVisible ? "border-slate-200 text-slate-400 hover:bg-slate-50" : "border-emerald-100 text-emerald-600 hover:bg-emerald-50"}`}
                                        title={
                                          !isCatVisible
                                            ? "Show Category"
                                            : "Hide Category"
                                        }
                                      >
                                        <div className="w-3.5 h-3.5 flex items-center justify-center font-bold text-[10px]">
                                          {!isCatVisible ? "👁️‍🗨️" : "👁️"}
                                        </div>
                                      </button>
                                    );
                                  })()}
                                  <button
                                    onClick={() => {
                                      setConfirmModal({
                                        isOpen: true,
                                        title: "Delete Category",
                                        message: `Do you want to permanently delete category "${cat.name}"? (Warning: products filed under this category will no longer display under this group until reclassified)`,
                                        onConfirm: () =>
                                          onDeleteCategory(cat.id),
                                      });
                                    }}
                                    className="p-1.5 border border-red-100 text-red-500 hover:bg-red-50 rounded-lg transition"
                                    title="Delete Category"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          });
                          })()
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: SLIDER BANNERS CAROUSEL MANAGER */}
              {activeTab === "slider" && (
                <div className="space-y-6 text-left">
                  <div className="space-y-1 pb-3 border-b border-slate-100">
                    <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-tight font-sans">
                      Front Page Carousel Banners Manager
                    </h3>
                    <p className="text-[10px] text-slate-500 font-sans">
                      Create new slider banners, edit existing advertisements,
                      or delete slide posts. Supports local device file uploads
                      and images directly from the web.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Part A: Create custom promotions banner */}
                    <div className="lg:col-span-4 bg-slate-50 border border-slate-200 p-4 sm:p-5 rounded-3xl space-y-4 font-sans">
                      <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
                        <PlusCircle className="w-4.5 h-4.5 text-pink-600" />
                        <h4 className="text-[10.5px] font-black uppercase text-slate-800 tracking-wider">
                          Create Promo Slide
                        </h4>
                      </div>

                      <div className="space-y-3 text-xs">
                        <div>
                          <label className="text-[9px] text-slate-400 font-extrabold uppercase block mb-0.5">
                            Slide Badge / Tag label
                          </label>
                          <input
                            type="text"
                            value={newSlideBadge}
                            onChange={(e) => setNewSlideBadge(e.target.value)}
                            className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 text-slate-700"
                            placeholder="e.g. Signature Collection"
                          />
                        </div>

                        <div>
                          <label className="text-[9px] text-slate-400 font-extrabold uppercase block mb-0.5">
                            Banner Heading Title
                          </label>
                          <input
                            type="text"
                            value={newSlideTitle}
                            onChange={(e) => setNewSlideTitle(e.target.value)}
                            className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 text-slate-700"
                            required
                            placeholder="Perfect Gifts for Every Birthday"
                          />
                        </div>

                        <div>
                          <label className="text-[9px] text-slate-400 font-extrabold uppercase block mb-0.5">
                            Banner Subtitle Details
                          </label>
                          <textarea
                            value={newSlideSubtitle}
                            onChange={(e) =>
                              setNewSlideSubtitle(e.target.value)
                            }
                            rows={3}
                            className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 resize-none font-medium text-slate-700"
                            required
                            placeholder="Describe layout messaging or promotion highlights..."
                          />
                        </div>

                        <div>
                          <label className="text-[9px] text-slate-400 font-extrabold uppercase block mb-0.5">
                            Image Location URL
                          </label>
                          <input
                            type="text"
                            value={newSlideImage}
                            onChange={(e) => setNewSlideImage(cleanImageUrl(e.target.value))}
                            className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-1 focus:ring-pink-500 text-slate-700"
                            placeholder="https://images.unsplash.com..."
                          />
                        </div>

                        <div>
                          <label className="text-[9px] text-indigo-500 font-extrabold uppercase block mb-1">
                            Or Upload from Local Device
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const inputEl = e.currentTarget;
                              const file = inputEl.files?.[0];
                              if (!file) return;
                              setIsUploadingNewSlideImage(true);
                              try {
                                const base64 = await compressImageFile(
                                  file,
                                  800,
                                  0.6,
                                );
                                setNewSlideImage(base64);
                              } catch (err) {
                                console.error(
                                  "Local slide upload failure:",
                                  err,
                                );
                                notifyAdmin("error", "Slide image compression failed. Try another JPG/PNG photo.");
                              } finally {
                                setIsUploadingNewSlideImage(false);
                                inputEl.value = "";
                              }
                            }}
                            className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-extrabold file:uppercase file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer animate-pulse"
                          />
                          {isUploadingNewSlideImage && (
                            <span className="text-[9px] text-pink-600 animate-pulse block mt-1">
                              Compressing local image...
                            </span>
                          )}
                        </div>

                        {newSlideImage && (
                          <div className="pt-1.5">
                            <span className="text-[9px] text-slate-400 font-extrabold uppercase block mb-1">
                              Upload Preview:
                            </span>
                            <div className="w-full h-24 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 relative">
                              <img
                                src={newSlideImage}
                                alt="Local preview"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => setNewSlideImage("")}
                                className="absolute top-1 right-1 bg-red-600 hover:bg-red-700 text-white rounded-full p-1"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}

                        <button
                          type="button"
                          disabled={
                            isUploadingNewSlideImage ||
                            !newSlideTitle.trim() ||
                            !newSlideSubtitle.trim()
                          }
                          onClick={async () => {
                            if (!newSlideImage) {
                              notifyAdmin(
                                "error",
                                "Please add a photo URL or upload from your device first!",
                              );
                              return;
                            }
                            if (onUpdateSlide) {
                              const uniqueId = `slide_${Date.now()}`;
                              const ok = await runAsyncSave(
                                "Uploading slide image to Firebase...",
                                () =>
                                  onUpdateSlide({
                                    id: uniqueId,
                                    title: newSlideTitle.trim(),
                                    badge: newSlideBadge.trim() || undefined,
                                    subtitle: newSlideSubtitle.trim(),
                                    image: newSlideImage.trim(),
                                  }),
                                "Slide banner added & saved permanently in Firebase!",
                              );
                              if (!ok) return;
                              // Clear states
                              setNewSlideTitle("");
                              setNewSlideBadge("");
                              setNewSlideSubtitle("");
                              setNewSlideImage("");
                            }
                          }}
                          className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white font-black uppercase text-[10.5px] tracking-wider rounded-xl transition flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" /> Add custom banner
                        </button>
                      </div>
                    </div>

                    {/* Part B: Managed Slide grids */}
                    <div className="lg:col-span-8 space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest font-mono">
                          Active Carousel Banner Lists ({slides.length})
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {slides.map((slide, index) => {
                          const isEditing = editingSlideId === slide.id;
                          return (
                            <div
                              key={slide.id}
                              className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs flex flex-col h-full font-sans relative"
                            >
                              {/* Slide numbering badge, top-left corner */}
                              <div className="absolute top-2 left-2 z-15 bg-slate-900/80 text-white font-mono text-[9px] px-2 py-0.5 rounded uppercase font-bold">
                                Banner #{index + 1}
                              </div>

                              {/* Absolute Delete Button top-right corner if not editing */}
                              {!isEditing && onDeleteSlide && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmModal({
                                      isOpen: true,
                                      title: "Delete Slide Banner",
                                      message:
                                        "Do you want to delete this custom slide banner?",
                                      onConfirm: () => onDeleteSlide(slide.id),
                                    });
                                  }}
                                  className="absolute top-2 right-2 z-15 bg-red-600 hover:bg-red-700 hover:scale-105 active:scale-95 text-white p-1.5 rounded-full shadow-md transition cursor-pointer"
                                  title="Delete this banner slide"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Image Preview Window */}
                              <div className="relative h-32 bg-slate-150 border-b border-slate-100 flex items-center justify-center overflow-hidden">
                                <img
                                  src={
                                    isEditing
                                      ? editingSlideImage || slide.image
                                      : slide.image
                                  }
                                  alt="Slide preview"
                                  className="w-full h-full object-cover object-center animate-fade-in"
                                  referrerPolicy="no-referrer"
                                />
                                {(isEditing
                                  ? editingSlideBadge
                                  : slide.badge) &&
                                  !isEditing && (
                                    <div className="absolute bottom-2 right-2 bg-rose-600 text-white text-[8px] font-black tracking-wider px-2 py-0.5 rounded-full uppercase">
                                      {slide.badge}
                                    </div>
                                  )}
                              </div>

                              {/* Slide Info & Editing details */}
                              <div className="p-4 flex-grow flex flex-col justify-between space-y-4">
                                {!isEditing ? (
                                  <div className="space-y-1.5 flex-grow">
                                    <h4 className="font-extrabold text-slate-800 text-xs sm:text-sm uppercase leading-snug">
                                      {slide.title}
                                    </h4>
                                    <p className="text-[10px] text-slate-500 font-bold tracking-tight">
                                      {slide.subtitle}
                                    </p>
                                    {slide.badge && (
                                      <span className="inline-block mt-1 text-[8.5px] bg-slate-100 text-slate-600 font-extrabold uppercase px-1.5 py-0.5 rounded-md">
                                        Badge: {slide.badge}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <div className="space-y-2.5 flex-grow text-xs">
                                    <div>
                                      <label className="text-[9px] text-slate-400 font-extrabold uppercase block mb-0.5">
                                        Slide Badge
                                      </label>
                                      <input
                                        type="text"
                                        value={editingSlideBadge}
                                        onChange={(e) =>
                                          setEditingSlideBadge(e.target.value)
                                        }
                                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:ring-1 focus:ring-pink-500"
                                        placeholder="e.g. Signature Collection"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-[9px] text-slate-400 font-extrabold uppercase block mb-0.5">
                                        Banner Title
                                      </label>
                                      <input
                                        type="text"
                                        value={editingSlideTitle}
                                        onChange={(e) =>
                                          setEditingSlideTitle(e.target.value)
                                        }
                                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:ring-1 focus:ring-pink-500"
                                        required
                                      />
                                    </div>

                                    <div>
                                      <label className="text-[9px] text-slate-400 font-extrabold uppercase block mb-0.5">
                                        Banner Subtitle Details
                                      </label>
                                      <textarea
                                        value={editingSlideSubtitle}
                                        onChange={(e) =>
                                          setEditingSlideSubtitle(
                                            e.target.value,
                                          )
                                        }
                                        rows={2}
                                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs focus:outline-none focus:ring-1 focus:ring-pink-500 resize-none"
                                        required
                                      />
                                    </div>

                                    <div>
                                      <label className="text-[9px] text-slate-400 font-extrabold uppercase block mb-0.5">
                                        Image Location URL
                                      </label>
                                      <input
                                        type="text"
                                        value={editingSlideImage}
                                        onChange={(e) =>
                                          setEditingSlideImage(e.target.value)
                                        }
                                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                                      />
                                    </div>

                                    <div>
                                      <label className="text-[9px] text-indigo-500 font-extrabold uppercase block mb-1">
                                        Or Upload from Local Device
                                      </label>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        onChange={async (e) => {
                                          const inputEl = e.currentTarget;
                                          const file = inputEl.files?.[0];
                                          if (!file) return;
                                          setIsUploadingSlideImage(true);
                                          try {
                                            const base64 =
                                              await compressImageFile(
                                                file,
                                                800,
                                                0.6,
                                              );
                                            setEditingSlideImage(base64);
                                          } catch (err) {
                                            console.error(
                                              "Local slide upload failure:",
                                              err,
                                            );
                                            notifyAdmin("error", "Slide image compression failed. Try another JPG/PNG photo.");
                                          } finally {
                                            setIsUploadingSlideImage(false);
                                            inputEl.value = "";
                                          }
                                        }}
                                        className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-extrabold file:uppercase file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer"
                                      />
                                      {isUploadingSlideImage && (
                                        <span className="text-[9px] text-pink-600 animate-pulse block mt-1">
                                          Compressing local image...
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )}

                                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-1.5 font-sans">
                                  {!isEditing ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingSlideId(slide.id);
                                        setEditingSlideTitle(slide.title);
                                        setEditingSlideBadge(slide.badge || "");
                                        setEditingSlideSubtitle(slide.subtitle);
                                        setEditingSlideImage(slide.image);
                                      }}
                                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 hover:text-slate-905 text-slate-600 text-[10px] font-black uppercase tracking-wider rounded-xl transition duration-150 flex items-center justify-center gap-1 cursor-pointer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" /> Edit
                                      Slide Info
                                    </button>
                                  ) : (
                                    <div className="flex w-full gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setEditingSlideId(null)}
                                        className="flex-1 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 text-[10px] font-black uppercase tracking-wider rounded-xl transition cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isUploadingSlideImage}
                                        onClick={async () => {
                                          if (
                                            !editingSlideTitle.trim() ||
                                            !editingSlideSubtitle.trim()
                                          )
                                            return;
                                          if (onUpdateSlide) {
                                            const ok = await runAsyncSave(
                                              "Saving slide banner to Firebase...",
                                              () =>
                                                onUpdateSlide({
                                                  id: slide.id,
                                                  title: editingSlideTitle.trim(),
                                                  badge: editingSlideBadge.trim(),
                                                  subtitle:
                                                    editingSlideSubtitle.trim(),
                                                  image:
                                                    editingSlideImage.trim() ||
                                                    slide.image,
                                                }),
                                              "Slide banner updated permanently in Firebase!",
                                            );
                                            if (ok) setEditingSlideId(null);
                                          } else {
                                            setEditingSlideId(null);
                                          }
                                        }}
                                        className="flex-1 py-1.5 bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                                      >
                                        <Check className="w-3 h-3" /> Save
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 7: LOOKBOOK GALLERY IMAGES CAROUSEL MANAGER */}
              {activeTab === "gallery" && (
                <div className="space-y-6 text-left font-sans">
                  <div className="space-y-1 pb-3 border-b border-slate-100">
                    <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-tight">
                      Lookbook Gallery Manager
                    </h3>
                    <p className="text-[10px] text-slate-500">
                      Introduce new lookbook pictures, upload direct snap shots
                      of real kitchen baked orders, or delete stale records.
                      These sync in real-time on the main landing page.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Part A: Create Lookbook picture */}
                    <div className="lg:col-span-4 bg-slate-50 border border-slate-200 p-4 sm:p-5 rounded-3xl space-y-4">
                      <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
                        <PlusCircle className="w-4.5 h-4.5 text-pink-600" />
                        <h4 className="text-[10.5px] font-black uppercase text-slate-800 tracking-wider">
                          Add Lookbook Pic
                        </h4>
                      </div>

                      <div className="space-y-3 text-xs">
                        <div>
                          <label className="text-[9px] text-slate-400 font-extrabold uppercase block mb-0.5">
                            Image Location URL
                          </label>
                          <input
                            type="text"
                            value={newGalleryImage}
                            onChange={(e) => setNewGalleryImage(cleanImageUrl(e.target.value))}
                            className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-1 focus:ring-pink-500 text-slate-700"
                            placeholder="https://images.unsplash.com..."
                          />
                        </div>

                        <div>
                          <label className="text-[9px] text-indigo-500 font-extrabold uppercase block mb-1">
                            Or Upload from Local Device
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const inputEl = e.currentTarget;
                              const file = inputEl.files?.[0];
                              if (!file) return;
                              setIsUploadingGalleryImage(true);
                              try {
                                const base64 = await compressImageFile(
                                  file,
                                  800,
                                  0.6,
                                );
                                setNewGalleryImage(base64);
                              } catch (err) {
                                console.error(
                                  "Local lookbook upload failure:",
                                  err,
                                );
                                notifyAdmin("error", "Gallery image compression failed. Try another JPG/PNG photo.");
                              } finally {
                                setIsUploadingGalleryImage(false);
                                inputEl.value = "";
                              }
                            }}
                            className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-extrabold file:uppercase file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer"
                          />
                          {isUploadingGalleryImage && (
                            <span className="text-[9px] text-pink-600 animate-pulse block mt-1">
                              Compressing local image...
                            </span>
                          )}
                        </div>

                        {newGalleryImage && (
                          <div className="pt-1.5">
                            <span className="text-[9px] text-slate-400 font-extrabold uppercase block mb-1">
                              Upload Preview:
                            </span>
                            <div className="w-full h-32 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 relative">
                              <img
                                src={newGalleryImage}
                                alt="Local preview"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => setNewGalleryImage("")}
                                className="absolute top-1.5 right-1.5 bg-red-600 hover:bg-red-700 text-white p-1 rounded-full shadow-md hover:scale-105 active:scale-95 transition cursor-pointer"
                                title="Remove photo"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        )}

                        <button
                          type="button"
                          disabled={!newGalleryImage || isUploadingGalleryImage}
                          onClick={async () => {
                            if (!newGalleryImage) return;
                            if (onAddGalleryItem) {
                              const ok = await runAsyncSave(
                                "Uploading lookbook photo to Firebase...",
                                () =>
                                  onAddGalleryItem({
                                    id: "gal_" + Date.now().toString(),
                                    image: newGalleryImage.trim(),
                                  }),
                                "Lookbook photo saved permanently in Firebase!",
                              );
                              if (!ok) return;
                            }
                            setNewGalleryImage("");
                          }}
                          className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 text-white font-extrabold text-[10.5px] uppercase tracking-wider rounded-2xl shadow-md shadow-pink-500/10 hover:shadow-lg hover:shadow-pink-500/15 transition-all duration-150 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
                        >
                          <Plus className="w-4 h-4" /> Add to Lookbook
                        </button>
                      </div>
                    </div>

                    {/* Part B: Active Lookbook Images database */}
                    <div className="lg:col-span-8 bg-white border border-slate-150 p-4 sm:p-5 rounded-3xl space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                        <div className="flex items-center gap-1.5">
                          <Layers className="w-4.5 h-4.5 text-slate-500" />
                          <h4 className="text-[10.5px] font-black uppercase text-slate-800 tracking-wider">
                            Active lookbook images ({galleryItems.length})
                          </h4>
                        </div>
                      </div>

                      {galleryItems.length === 0 ? (
                        <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                          <p className="text-xs text-slate-400 font-medium">
                            No custom lookbook pictures loaded in database!
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {galleryItems.map((item) => {
                            return (
                              <div
                                key={item.id}
                                className="relative group rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 aspect-square shadow-sm flex flex-col justify-between"
                              >
                                <img
                                  src={item.image}
                                  alt="Gallery Item"
                                  className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                                />

                                <div className="absolute top-2 right-2 flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmModal({
                                        isOpen: true,
                                        title: "Delete Lookbook Image",
                                        message:
                                          "Do you want to delete this lookbook gallery image?",
                                        onConfirm: () => {
                                          if (onDeleteGalleryItem)
                                            onDeleteGalleryItem(item.id);
                                        },
                                      });
                                    }}
                                    className="bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-full shadow-md transition cursor-pointer"
                                    title="Delete lookbook image"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: TASTE PICK CURATION */}
              {activeTab === "taste_pick_curation" && (
                <TastePickCurationTab
                  localConfig={localConfig}
                  setLocalConfig={setLocalConfig}
                  onUpdateStoreConfig={(cfg) =>
                    saveStoreConfigSafely(cfg, "Taste Pick categories saved permanently to Firebase!")
                  }
                  onNotify={notifyAdmin}
                  products={products}
                />
              )}

              {/* TAB: FLOWERS CURATION (legacy route alias flower_curation only — flowers_curation already handled above) */}
              {activeTab === "flower_curation" && (
                <FlowersCurationTab
                  localConfig={localConfig}
                  setLocalConfig={setLocalConfig}
                  onUpdateStoreConfig={(cfg) =>
                    saveStoreConfigSafely(cfg, "Flowers Curation saved permanently to Firebase!")
                  }
                  onNotify={notifyAdmin}
                  products={products}
                />
              )}

              {/* TAB: BIRTHDAY CURATION */}
              {activeTab === "birthday_curation" && (
                <BirthdayCurationTab
                  localConfig={localConfig}
                  setLocalConfig={setLocalConfig}
                  onUpdateStoreConfig={(cfg) =>
                    saveStoreConfigSafely(cfg, "Birthday Curation saved permanently to Firebase!")
                  }
                  onNotify={notifyAdmin}
                  products={products}
                  onUpdateProduct={onUpdateProduct}
                />
              )}

              {/* TAB: PLANTS CURATION */}
              {activeTab === "plants_curation" && (
                <PlantCurationTab
                  localConfig={localConfig}
                  setLocalConfig={setLocalConfig}
                  onUpdateStoreConfig={(cfg) =>
                    saveStoreConfigSafely(cfg, "Plant Curation config saved permanently to Firebase!")
                  }
                  onNotify={notifyAdmin}
                  products={products}
                  onUpdateProduct={onUpdateProduct}
                />
              )}

              {/* TAB: CAKES CURATION */}
              {activeTab === "cakes_curation" && (
                <CakesCurationTab
                  localConfig={localConfig}
                  setLocalConfig={setLocalConfig}
                  onUpdateStoreConfig={(cfg) =>
                    saveStoreConfigSafely(cfg, "Cake Landing Curation saved permanently to Firebase!")
                  }
                  onNotify={notifyAdmin}
                  products={products}
                />
              )}

              {/* TAB: DELIVERY ENGINE */}
              {activeTab === "delivery" && (
                <DeliveryConfigEditor
                  localConfig={localConfig}
                  onUpdateStoreConfig={(config) => {
                    setRawLocalConfig(config);
                    setHasUnsavedConfig(false);
                    return saveStoreConfigSafely(
                      config,
                      "Delivery configuration saved permanently!",
                    );
                  }}
                />
              )}

              {/* TAB 8: STORE CUSTOMIZER SETTINGS PANEL */}
              {activeTab === "settings" && (
                <div className="space-y-6 max-w-5xl">
                  {/* STORE OPERATING HOURS & MASTER OVERRIDE CONTROL CARD */}
                  <div className="bg-gradient-to-r from-pink-50 via-rose-50 to-amber-50 rounded-3xl p-6 border border-pink-200/80 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-pink-600 text-white flex items-center justify-center font-black text-lg">
                          ⏰
                        </div>
                        <div>
                          <h4 className="text-xs sm:text-sm font-black text-slate-900">
                            Store Operating Hours & Master Control (12:00 AM - 8:00 PM)
                          </h4>
                          <p className="text-[10px] text-slate-600 font-bold">
                            Orders and online payments are automatically active between 12:00 AM and 8:00 PM. Use manual override below to pause store anytime.
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-pink-100 space-y-3">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                          <span className="text-xs font-black text-slate-800 block">
                            Manual Store Closure Switch (Synced via Firestore)
                          </span>
                          <p className="text-[10px] text-slate-500 font-semibold">
                            When turned ON, store is closed immediately across all devices and customers cannot place orders or make payments.
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              if (!localConfig) return;
                              const nextClosed = !Boolean(localConfig.manualClosed);
                              const updatedConfig = {
                                ...localConfig,
                                manualClosed: nextClosed,
                              };
                              setLocalConfig(updatedConfig);
                              saveStoreConfigSafely(
                                updatedConfig,
                                nextClosed ? "Store closed immediately across all devices." : "Store reopened for orders!",
                              );
                            }}
                            className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs ${
                              localConfig?.manualClosed
                                ? "bg-red-600 text-white hover:bg-red-700"
                                : "bg-emerald-600 text-white hover:bg-emerald-700"
                            }`}
                          >
                            {localConfig?.manualClosed
                              ? "🔴 Store Closed (Manual)"
                              : "🟢 Store Open (Accepting Orders)"}
                          </button>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-pink-50 flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          placeholder="Custom Store Closed Banner Message (optional)..."
                          value={localConfig?.customStoreClosedMessage || ""}
                          onChange={(e) => {
                            if (localConfig) {
                              setLocalConfig({
                                ...localConfig,
                                customStoreClosedMessage: e.target.value,
                              });
                            }
                          }}
                          className="flex-1 text-xs font-semibold p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (localConfig) {
                              saveStoreConfigSafely(localConfig, "Store closure message saved permanently to Firebase!");
                            }
                          }}
                          className="px-4 py-2 bg-slate-900 hover:bg-black text-white text-[10px] font-black uppercase rounded-xl cursor-pointer shrink-0"
                        >
                          Save Message
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Header Intro Banner */}
                  <div className="bg-slate-900 text-white rounded-3xl p-6 relative overflow-hidden shadow-lg shadow-slate-900/10">
                    <div className="relative z-10 space-y-1.5 p-1">
                      <span className="text-[9px] bg-pink-600 font-extrabold px-2 py-0.5 rounded tracking-widest block w-fit">
                        PREMIUM CUSTOMIZER
                      </span>
                      <h3 className="text-sm font-black text-white uppercase tracking-tight">
                        Homepage Visual Layout Guardroom
                      </h3>
                      <p className="text-[10.5px] text-slate-350 leading-relaxed font-semibold">
                        Regulate the content of your storefront "About" segment
                        or alter the custom cake lookbook sub-collection cards.
                        All revisions publish immediately in real-time.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* LEFT PANEL: ABOUT SECTION CONTROLLERS */}
                    <div className="bg-white rounded-3xl p-5 border border-slate-150 space-y-4 shadow-sm">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-50 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">📢</span>
                          <div>
                            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-800">
                              Section: About segment points
                            </h4>
                            <span className="text-[9px] text-slate-400 font-bold">
                              Write up to 3 gorgeous points to express store
                              specialty
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (localConfig) {
                              void saveStoreConfigSafely(
                                localConfig,
                                "About section saved permanently to Firebase!",
                              );
                            }
                          }}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-black text-white text-[9.5px] font-black uppercase rounded-xl cursor-pointer shrink-0 transition"
                        >
                          Save About
                        </button>
                      </div>

                      {[0, 1, 2].map((idx) => {
                        const val = localConfig?.aboutPoints?.[idx] || "";
                        return (
                          <div key={idx} className="space-y-1">
                            <label className="text-[10px] text-slate-500 font-extrabold block">
                              Specialty Point #{idx + 1}
                            </label>
                            <input
                              type="text"
                              value={val}
                              placeholder={`Point #${idx + 1}`}
                              onChange={(e) => {
                                const temp = [
                                  ...(localConfig?.aboutPoints || ["", "", ""]),
                                ];
                                temp[idx] = e.target.value;
                                if (localConfig) {
                                  setLocalConfig({
                                    ...localConfig,
                                    aboutPoints: temp,
                                  });
                                }
                              }}
                              className="w-full text-xs font-semibold p-2.5 bg-slate-5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                            />
                          </div>
                        );
                      })}

                      {/* About background URL */}
                      <div className="space-y-2 border-t border-slate-50 pt-3">
                        <label className="text-[10px] text-slate-500 font-extrabold block">
                          About Section Background Backdrop
                        </label>

                        <div className="flex items-center gap-3">
                          {/* Image preview box */}
                          <div className="w-16 h-16 rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0">
                            <img
                              src={
                                localConfig?.aboutBgImage ||
                                "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=1200&q=80"
                              }
                              alt="Backdrop preview"
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="flex-1 space-y-1.5">
                            <input
                              type="text"
                              value={localConfig?.aboutBgImage || ""}
                              placeholder="Paste visual backdrop photo URL"
                              onChange={(e) => {
                                if (localConfig) {
                                  setLocalConfig({
                                    ...localConfig,
                                    aboutBgImage: cleanImageUrl(e.target.value),
                                  });
                                }
                              }}
                              className="w-full text-[10.5px] font-mono p-2 bg-slate-5 border border-slate-200 rounded-lg focus:outline-none"
                            />

                            <div className="mt-2">
                              <label className="text-[9px] text-slate-500 font-bold block mb-1">
                                Upload Local Image (Auto-saves to Firebase)
                              </label>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={async (e) => {
                                  const inputEl = e.currentTarget;
                                  const file = inputEl.files?.[0];
                                  if (file) {
                                    try {
                                      const base64 = await compressImageFile(
                                        file,
                                        800,
                                        0.6,
                                      );
                                      if (localConfig) {
                                        const nextConfig = {
                                          ...localConfig,
                                          aboutBgImage: base64,
                                        };
                                        setLocalConfig(nextConfig);
                                        await saveStoreConfigSafely(
                                          nextConfig,
                                          "About section backdrop uploaded & saved permanently to Firebase!",
                                        );
                                      }
                                    } catch (err) {
                                      console.error(
                                        "About image upload failed to compress:",
                                        err,
                                      );
                                      notifyAdmin(
                                        "error",
                                        "Image upload failed. The photo might be too large or unsupported (HEIC). Please try another photo.",
                                      );
                                    } finally {
                                      inputEl.value = "";
                                    }
                                  }
                                }}
                                className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-extrabold file:uppercase file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* BOTTOM PANEL: CUSTOM BANNERS */}
                    <div className="bg-white rounded-3xl p-5 border border-slate-150 space-y-4 shadow-sm lg:col-span-3">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-50 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">🖼️</span>
                          <div>
                            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-800">
                              Custom Banners
                            </h4>
                            <span className="text-[9px] text-slate-400 font-bold">
                              Modify top offer banner and personalized gifts banner (uploads save automatically)
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (localConfig) {
                              void saveStoreConfigSafely(
                                localConfig,
                                "Custom Banners saved permanently to Firebase!",
                              );
                            }
                          }}
                          className="px-4 py-1.5 bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-black uppercase rounded-xl cursor-pointer shrink-0 transition"
                        >
                          Save Banners
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Top Offer Banner */}
                        <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <label className="text-[10px] text-slate-700 font-extrabold uppercase block tracking-wider">
                            Top Offer Banner (Above Best Sellers)
                          </label>
                          <input
                            type="text"
                            placeholder="Banner Text / Offer (optional)"
                            value={localConfig?.topOfferBannerText || ""}
                            onChange={(e) => {
                              if (localConfig) {
                                setLocalConfig({ ...localConfig, topOfferBannerText: e.target.value });
                              }
                            }}
                            className="w-full text-xs font-semibold p-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                          <input
                            type="text"
                            placeholder="Banner Image URL (optional)"
                            value={localConfig?.topOfferBannerImage || ""}
                            onChange={(e) => {
                              if (localConfig) {
                                setLocalConfig({ ...localConfig, topOfferBannerImage: cleanImageUrl(e.target.value) });
                              }
                            }}
                            className="w-full text-xs font-semibold p-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                          <div>
                            <label className="text-[9px] text-slate-500 font-bold block mb-1">
                              Upload Local Image (Auto-saves)
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const inputEl = e.currentTarget;
                                const file = inputEl.files?.[0];
                                if (file) {
                                  try {
                                    const base64 = await compressImageFile(file, 800, 0.6);
                                    if (localConfig) {
                                      const nextCfg = { ...localConfig, topOfferBannerImage: base64 };
                                      setLocalConfig(nextCfg);
                                      await saveStoreConfigSafely(nextCfg, "Top Offer Banner uploaded & saved permanently to Firebase!");
                                    }
                                  } catch (err) {
                                    notifyAdmin("error", "Image upload failed. Try another JPG/PNG photo.");
                                  } finally {
                                    inputEl.value = "";
                                  }
                                }
                              }}
                              className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-extrabold file:uppercase file:bg-pink-50 file:text-pink-700 cursor-pointer"
                            />
                          </div>
                        </div>

                        {/* Personalized Gifts Banner */}
                        <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <label className="text-[10px] text-slate-700 font-extrabold uppercase block tracking-wider">
                            Personalized Gifts Banner
                          </label>
                          <input
                            type="text"
                            placeholder="Banner Image URL (optional)"
                            value={localConfig?.personalizedGiftsBannerImage || ""}
                            onChange={(e) => {
                              if (localConfig) {
                                setLocalConfig({ ...localConfig, personalizedGiftsBannerImage: cleanImageUrl(e.target.value) });
                              }
                            }}
                            className="w-full text-xs font-semibold p-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                          <div>
                            <label className="text-[9px] text-slate-500 font-bold block mb-1">
                              Upload Local Image (Auto-saves)
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const inputEl = e.currentTarget;
                                const file = inputEl.files?.[0];
                                if (file) {
                                  try {
                                    const base64 = await compressImageFile(file, 800, 0.6);
                                    if (localConfig) {
                                      const nextCfg = { ...localConfig, personalizedGiftsBannerImage: base64 };
                                      setLocalConfig(nextCfg);
                                      await saveStoreConfigSafely(nextCfg, "Personalized Gifts Banner uploaded & saved permanently to Firebase!");
                                    }
                                  } catch (err) {
                                    notifyAdmin("error", "Image upload failed. Try another JPG/PNG photo.");
                                  } finally {
                                    inputEl.value = "";
                                  }
                                }
                              }}
                              className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-extrabold file:uppercase file:bg-pink-50 file:text-pink-700 cursor-pointer"
                            />
                          </div>
                        </div>

                        {/* Gifts for Him Banner */}
                        <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <label className="text-[10px] text-slate-700 font-extrabold uppercase block tracking-wider">
                            Gifts for Him Banner
                          </label>
                          <input
                            type="text"
                            placeholder="Banner Image URL (optional)"
                            value={localConfig?.giftsForHimBannerImage || ""}
                            onChange={(e) => {
                              if (localConfig) {
                                setLocalConfig({ ...localConfig, giftsForHimBannerImage: cleanImageUrl(e.target.value) });
                              }
                            }}
                            className="w-full text-xs font-semibold p-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                          <div>
                            <label className="text-[9px] text-slate-500 font-bold block mb-1">
                              Upload Local Image (Auto-saves)
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const inputEl = e.currentTarget;
                                const file = inputEl.files?.[0];
                                if (file) {
                                  try {
                                    const base64 = await compressImageFile(file, 800, 0.6);
                                    if (localConfig) {
                                      const nextCfg = { ...localConfig, giftsForHimBannerImage: base64 };
                                      setLocalConfig(nextCfg);
                                      await saveStoreConfigSafely(nextCfg, "Gifts for Him Banner uploaded & saved permanently to Firebase!");
                                    }
                                  } catch (err) {
                                    notifyAdmin("error", "Image upload failed. Try another JPG/PNG photo.");
                                  } finally {
                                    inputEl.value = "";
                                  }
                                }
                              }}
                              className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-extrabold file:uppercase file:bg-pink-50 file:text-pink-700 cursor-pointer"
                            />
                          </div>
                        </div>

                        {/* Gifts for Her Banner */}
                        <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <label className="text-[10px] text-slate-700 font-extrabold uppercase block tracking-wider">
                            Gifts for Her Banner
                          </label>
                          <input
                            type="text"
                            placeholder="Banner Image URL (optional)"
                            value={localConfig?.giftsForHerBannerImage || ""}
                            onChange={(e) => {
                              if (localConfig) {
                                setLocalConfig({ ...localConfig, giftsForHerBannerImage: cleanImageUrl(e.target.value) });
                              }
                            }}
                            className="w-full text-xs font-semibold p-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                          <div>
                            <label className="text-[9px] text-slate-500 font-bold block mb-1">
                              Upload Local Image (Auto-saves)
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const inputEl = e.currentTarget;
                                const file = inputEl.files?.[0];
                                if (file) {
                                  try {
                                    const base64 = await compressImageFile(file, 800, 0.6);
                                    if (localConfig) {
                                      const nextCfg = { ...localConfig, giftsForHerBannerImage: base64 };
                                      setLocalConfig(nextCfg);
                                      await saveStoreConfigSafely(nextCfg, "Gifts for Her Banner uploaded & saved permanently to Firebase!");
                                    }
                                  } catch (err) {
                                    notifyAdmin("error", "Image upload failed. Try another JPG/PNG photo.");
                                  } finally {
                                    inputEl.value = "";
                                  }
                                }
                              }}
                              className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-extrabold file:uppercase file:bg-pink-50 file:text-pink-700 cursor-pointer"
                            />
                          </div>
                        </div>

                        {/* Cakes for Him Banner */}
                        <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <label className="text-[10px] text-slate-700 font-extrabold uppercase block tracking-wider">
                            Cakes for Him Banner
                          </label>
                          <input
                            type="text"
                            placeholder="Banner Image URL (optional)"
                            value={localConfig?.cakesForHimBannerImage || ""}
                            onChange={(e) => {
                              if (localConfig) {
                                setLocalConfig({ ...localConfig, cakesForHimBannerImage: cleanImageUrl(e.target.value) });
                              }
                            }}
                            className="w-full text-xs font-semibold p-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                          <div>
                            <label className="text-[9px] text-slate-500 font-bold block mb-1">
                              Upload Local Image (Auto-saves)
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const inputEl = e.currentTarget;
                                const file = inputEl.files?.[0];
                                if (file) {
                                  try {
                                    const base64 = await compressImageFile(file, 800, 0.6);
                                    if (localConfig) {
                                      const nextCfg = { ...localConfig, cakesForHimBannerImage: base64 };
                                      setLocalConfig(nextCfg);
                                      await saveStoreConfigSafely(nextCfg, "Cakes for Him Banner uploaded & saved permanently to Firebase!");
                                    }
                                  } catch (err) {
                                    notifyAdmin("error", "Image upload failed. Try another JPG/PNG photo.");
                                  } finally {
                                    inputEl.value = "";
                                  }
                                }
                              }}
                              className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-extrabold file:uppercase file:bg-pink-50 file:text-pink-700 cursor-pointer"
                            />
                          </div>
                        </div>

                        {/* Cakes for Her Banner */}
                        <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <label className="text-[10px] text-slate-700 font-extrabold uppercase block tracking-wider">
                            Cakes for Her Banner
                          </label>
                          <input
                            type="text"
                            placeholder="Banner Image URL (optional)"
                            value={localConfig?.cakesForHerBannerImage || ""}
                            onChange={(e) => {
                              if (localConfig) {
                                setLocalConfig({ ...localConfig, cakesForHerBannerImage: cleanImageUrl(e.target.value) });
                              }
                            }}
                            className="w-full text-xs font-semibold p-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
                          />
                          <div>
                            <label className="text-[9px] text-slate-500 font-bold block mb-1">
                              Upload Local Image (Auto-saves)
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const inputEl = e.currentTarget;
                                const file = inputEl.files?.[0];
                                if (file) {
                                  try {
                                    const base64 = await compressImageFile(file, 800, 0.6);
                                    if (localConfig) {
                                      const nextCfg = { ...localConfig, cakesForHerBannerImage: base64 };
                                      setLocalConfig(nextCfg);
                                      await saveStoreConfigSafely(nextCfg, "Cakes for Her Banner uploaded & saved permanently to Firebase!");
                                    }
                                  } catch (err) {
                                    notifyAdmin("error", "Image upload failed. Try another JPG/PNG photo.");
                                  } finally {
                                    inputEl.value = "";
                                  }
                                }
                              }}
                              className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[9px] file:font-extrabold file:uppercase file:bg-pink-50 file:text-pink-700 cursor-pointer"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT PANEL: CAKE CATEGORY DIRECT CUSTOMIZABILITY */}
                    <div className="bg-white rounded-3xl p-5 border border-slate-150 space-y-4 shadow-sm">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-50 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">🎂</span>
                          <div>
                            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-800">
                              4 Main Cake Category Cards
                            </h4>
                            <span className="text-[9px] text-slate-400 font-bold">
                              Customize name tags & backdrop banners for the 4
                              core columns
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (localConfig) {
                              void saveStoreConfigSafely(
                                localConfig,
                                "4 Main Cake Category Cards saved permanently to Firebase!",
                              );
                            }
                          }}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[9.5px] font-black uppercase rounded-xl cursor-pointer shrink-0 transition"
                        >
                          Save Cakes
                        </button>
                      </div>

                      <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
                        {(() => {
                          const defaultIds = [
                            "photo_cake",
                            "bento_cake",
                            "pinata_cake",
                            "kids_cake",
                          ];
                          const defaultNames = [
                            "Photo Cake",
                            "Bento Cake",
                            "Pinata Cake",
                            "Kids Cake",
                          ];
                          const defaultTags = [
                            "Custom Edible Print",
                            "Mini Aesthetic",
                            "Hammer Surprise",
                            "Fun Theme Designs",
                          ];
                          const rawList = localConfig?.cakeSubcategories || [];
                          const normalizedList: StoreConfigItem[] = [0, 1, 2, 3].map(
                            (i) =>
                              rawList[i] || {
                                id: defaultIds[i],
                                name: defaultNames[i],
                                image: "",
                                tag: defaultTags[i],
                              },
                          );

                          return normalizedList.map((item, index) => (
                            <div
                              key={index}
                              className="p-3 border border-slate-100 rounded-2xl bg-slate-50/50 space-y-2.5"
                            >
                              <div className="flex items-center justify-between border-b border-slate-100/50 pb-1.5 mb-1 bg-white/70 p-1 px-2 rounded-lg">
                                <span className="text-[9.5px] text-indigo-755 font-black uppercase tracking-wider font-mono">
                                  Category Card #{index + 1}
                                </span>
                                <span className="text-[8px] bg-indigo-50 text-indigo-700 font-black px-1.5 py-0.5 rounded tracking-wide">
                                  ID: {item.id}
                                </span>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                  <label className="text-[9px] text-slate-500 font-bold block">
                                    Display Name
                                  </label>
                                  <input
                                    type="text"
                                    value={item.name}
                                    placeholder={defaultNames[index]}
                                    onChange={(e) => {
                                      const nextList = [...normalizedList];
                                      nextList[index] = {
                                        ...item,
                                        name: e.target.value,
                                      };
                                      if (localConfig) {
                                        setLocalConfig({
                                          ...localConfig,
                                          cakeSubcategories: nextList,
                                        });
                                      }
                                    }}
                                    className="w-full text-xs font-semibold p-2 bg-white border border-slate-150 rounded-lg"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[9px] text-slate-500 font-bold block">
                                    Sub-badge Label
                                  </label>
                                  <input
                                    type="text"
                                    value={item.tag}
                                    placeholder={defaultTags[index]}
                                    onChange={(e) => {
                                      const nextList = [...normalizedList];
                                      nextList[index] = {
                                        ...item,
                                        tag: e.target.value,
                                      };
                                      if (localConfig) {
                                        setLocalConfig({
                                          ...localConfig,
                                          cakeSubcategories: nextList,
                                        });
                                      }
                                    }}
                                    className="w-full text-xs font-semibold p-2 bg-white border border-slate-150 rounded-lg"
                                  />
                                </div>
                              </div>

                              <div className="space-y-1">
                                <label className="text-[9px] text-slate-500 font-bold block">
                                  Card visual image backdrop source
                                </label>
                                <div className="flex items-center gap-2">
                                  <div className="w-10 h-10 rounded-lg bg-teal-50 border border-slate-100 overflow-hidden shrink-0">
                                    <img
                                      src={
                                        item.image ||
                                        "https://images.unsplash.com/photo-1621303837174-89787a7d4729?auto=format&fit=crop&w=400&q=80"
                                      }
                                      className="w-full h-full object-cover"
                                      alt="Sub category preview"
                                    />
                                  </div>
                                  <div className="flex-1 space-y-1">
                                    <input
                                      type="text"
                                      value={item.image}
                                      placeholder="https://images.unsplash.com/..."
                                      onChange={(e) => {
                                        const nextList = [...normalizedList];
                                        nextList[index] = {
                                          ...item,
                                          image: cleanImageUrl(e.target.value),
                                        };
                                        if (localConfig) {
                                          setLocalConfig({
                                            ...localConfig,
                                            cakeSubcategories: nextList,
                                          });
                                        }
                                      }}
                                      className="w-full text-[9px] font-mono p-1.5 bg-white border border-slate-155 rounded-md"
                                    />
                                    <div className="pt-1">
                                      <input
                                        type="file"
                                        accept="image/*"
                                        onChange={async (e) => {
                                          const inputEl = e.currentTarget;
                                          const file = inputEl.files?.[0];
                                          if (file) {
                                            try {
                                              const base64 =
                                                await compressImageFile(
                                                  file,
                                                  400,
                                                  0.5,
                                                );
                                              const nextList = [...normalizedList];
                                              nextList[index] = {
                                                ...item,
                                                image: base64,
                                              };
                                              if (localConfig) {
                                                const nextCfg = {
                                                  ...localConfig,
                                                  cakeSubcategories: nextList,
                                                };
                                                setLocalConfig(nextCfg);
                                                await saveStoreConfigSafely(
                                                  nextCfg,
                                                  `${item.name || defaultNames[index]} photo uploaded & saved permanently!`,
                                                );
                                              }
                                            } catch (err) {
                                              console.error(
                                                "Subcategory image compression failed:",
                                                err,
                                              );
                                              notifyAdmin(
                                                "error",
                                                "Image upload failed. The photo might be too large or unsupported (HEIC). Please try another photo.",
                                              );
                                            } finally {
                                              inputEl.value = "";
                                            }
                                          }
                                        }}
                                        className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[9px] file:font-extrabold file:uppercase file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                    {/* DECORATION 4 CATEGORY CARDS (DIRECTLY BELOW CUSTOM CAKE CATEGORIES) */}
                    <SubcategoryEditor
                      title="4 Decoration Category Cards"
                      icon="🎈"
                      description="Customize name tags & photos for Birthday, Anniversary Romantic, Baby Welcome, Festive & Theme Decoration"
                      configKey="decorationSubcategories"
                      defaultIds={["birthday_decoration", "anniversary_romantic_decoration", "baby_welcome", "festive_theme_decoration"]}
                      defaultNames={["Birthday Decoration", "Anniversary Romantic Decoration", "Baby Welcome", "Festive and Theme Decoration"]}
                      defaultTags={["Party Setup", "Romantic Glow", "Welcome Baby", "Seasonal Decor"]}
                      defaultImages={[
                        "/images/decor_birthday.jpg",
                        "/images/decor_anniversary.jpg",
                        "/images/decor_baby_welcome.jpg",
                        "/images/decor_festive_theme.jpg"
                      ]}
                      localConfig={localConfig}
                      setLocalConfig={setLocalConfig}
                      onAutoSaveConfig={(cfg, msg) => saveStoreConfigSafely(cfg, msg)}
                      onNotify={notifyAdmin}
                      accentColor="indigo"
                      products={products}
                    />
                    {/* YOUR TASTE PICK FLAVORS */}
                    <SubcategoryEditor
                      title="Your Taste Pick Flavors"
                      icon="😋"
                      description="Customize flavors for the 'Your Taste Pick' section in Cakes (Red Velvet, White Forest, etc.)"
                      configKey="tastePickSubcategories"
                      defaultIds={["taste_redvelvet", "taste_whiteforest", "taste_strawberry", "taste_blueberry", "taste_rasmalai", "taste_fruit", "taste_mango", "taste_butterscotch", "taste_kitkat"]}
                      defaultNames={["Red Velvet", "White Forest", "Strawberry", "Blueberry", "Rasmalai", "Fresh Fruit", "Mango Delight", "Butterscotch Crunch", "Kitkat & Gems"]}
                      defaultTags={["Lush & Soft", "Vanilla & Cream", "Berry Love", "Fresh Berry", "Indian Fusion", "Healthy Delight", "King of Fruits", "Crunchy & Sweet", "Chocolate Crunch"]}
                      defaultImages={[
                        "https://images.unsplash.com/photo-1586788224331-947f68671caf?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1535141192574-5d4897c13636?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1599818815187-578500249870?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=400&q=80"
                      ]}
                      localConfig={localConfig}
                      setLocalConfig={setLocalConfig}
                      onAutoSaveConfig={(cfg, msg) => saveStoreConfigSafely(cfg, msg)}
                      onNotify={notifyAdmin}
                      products={products}
                    />

                    {/* THIRD PANEL: GIFTS & COMBOS CATEGORY CARDS */}
                    <SubcategoryEditor
                      title="4 Main Gift & Combo cards"
                      icon="🎁"
                      description="Customize name tags & backdrop banners for the 4 gift columns"
                      configKey="giftSubcategories"
                      defaultIds={["flower_combos", "cake_combos", "chocolate_flower", "personalised_combos"]}
                      defaultNames={["Flower Combos", "Cake Combos", "Chocolate & Flower", "Personalised Combos"]}
                      defaultTags={["Blooms & Chocolates", "Dessert & Toy Kits", "Sweetest Greetings", "Memories & Decor"]}
                      defaultImages={[
                        "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=400&q=80"
                      ]}
                      localConfig={localConfig}
                      setLocalConfig={setLocalConfig}
                      onAutoSaveConfig={(cfg, msg) => saveStoreConfigSafely(cfg, msg)}
                      onNotify={notifyAdmin}
                      accentColor="pink"
                      products={products}
                    />

                    {/* FOURTH PANEL: DIWALI CARDS */}
                    <SubcategoryEditor
                      title="4 Diwali Special cards"
                      icon="🪔"
                      description="Customize name tags & backdrop banners for the 4 Diwali columns"
                      configKey="dewaliSubcategories"
                      defaultIds={["special_chocolate", "sweets", "dryfruits", "diya_candle"]}
                      defaultNames={["Special Chocolate", "Sweets", "Dry Fruits", "Diya & Candles"]}
                      defaultTags={["Festive Treats", "Traditional Joy", "Healthy Gifting", "Light & Prosperity"]}
                      defaultImages={[
                        "https://images.unsplash.com/photo-1548907040-4baa42d10919?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1599598425947-33004a43b248?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1593955610816-568377e8ea69?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1533088034057-0ae6b90de25f?auto=format&fit=crop&w=400&q=80"
                      ]}
                      localConfig={localConfig}
                      setLocalConfig={setLocalConfig}
                      onAutoSaveConfig={(cfg, msg) => saveStoreConfigSafely(cfg, msg)}
                      onNotify={notifyAdmin}
                      accentColor="rose"
                      products={products}
                    />

                    {/* FIFTH PANEL: RAKHI CARDS */}
                    <SubcategoryEditor
                      title="4 Rakhi Special cards"
                      icon="🧵"
                      description="Customize name tags & backdrop banners for the 4 Rakhi columns"
                      configKey="rakhiSubcategories"
                      defaultIds={["rakhi_dryfruits", "bhai_vhabi_rakhi", "rakhi_sweets", "rakhi_chocolate"]}
                      defaultNames={["Rakhi & Dryfruits", "Bhai & Vhabi Rakhi", "Rakhi With Sweets", "Rakhi With Chocolate"]}
                      defaultTags={["Healthy Assortment", "Couple Pairings", "Sweet Bonding", "Choco Delight"]}
                      defaultImages={[
                        "https://images.unsplash.com/photo-1593955610816-568377e8ea69?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1599598425947-33004a43b248?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1548907040-4baa42d10919?auto=format&fit=crop&w=400&q=80"
                      ]}
                      localConfig={localConfig}
                      setLocalConfig={setLocalConfig}
                      onAutoSaveConfig={(cfg, msg) => saveStoreConfigSafely(cfg, msg)}
                      onNotify={notifyAdmin}
                      accentColor="teal"
                      products={products}
                    />

                    {/* SIXTH PANEL: PHOTO TO ART CARDS */}
                    <SubcategoryEditor
                      title="4 Photo to Art cards"
                      icon="🎨"
                      description="Customize name tags & backdrop banners for the Photo to Art columns"
                      configKey="photoToArtSubcategories"
                      defaultIds={["water_colour", "oil_painting", "sketch", "acrylic"]}
                      defaultNames={["Water Colour", "Oil Painting", "Sketch", "Acrylic"]}
                      defaultTags={["Vibrant Splashes", "Classic Strokes", "Pencil Masters", "Bold Textures"]}
                      defaultImages={[
                        "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1510912196160-58c03dc80a6b?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1581452695505-1a87e596bb5d?auto=format&fit=crop&w=400&q=80"
                      ]}
                      localConfig={localConfig}
                      setLocalConfig={setLocalConfig}
                      onAutoSaveConfig={(cfg, msg) => saveStoreConfigSafely(cfg, msg)}
                      onNotify={notifyAdmin}
                      accentColor="indigo"
                      products={products}
                    />

                    {/* SEVENTH PANEL: HAND CRAFT CARDS */}
                    <SubcategoryEditor
                      title="4 Hand Craft cards"
                      icon="🧸"
                      description="Customize name tags & backdrop banners for the Hand Craft columns"
                      configKey="handCraftSubcategories"
                      defaultIds={["key_ring", "jewellery", "clay_art", "resin_art"]}
                      defaultNames={["Key Ring", "Jewellery", "Clay Art", "Resin Art"]}
                      defaultTags={["Custom Charms", "Handmade Elegance", "Molded Decor", "Glossy Keepsakes"]}
                      defaultImages={[
                        "https://images.unsplash.com/photo-1620002167195-d2274b5952f4?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1618331835717-801e976710b2?auto=format&fit=crop&w=400&q=80"
                      ]}
                      localConfig={localConfig}
                      setLocalConfig={setLocalConfig}
                      onAutoSaveConfig={(cfg, msg) => saveStoreConfigSafely(cfg, msg)}
                      onNotify={notifyAdmin}
                      accentColor="blue"
                      products={products}
                    />

                    {/* EIGHTH PANEL: NEW YEAR CARDS */}
                    <SubcategoryEditor
                      title="4 New Year Special cards"
                      icon="🎆"
                      description="Customize name tags & backdrop banners for the 4 New Year columns"
                      configKey="newYearSubcategories"
                      defaultIds={["new_year_cakes", "new_year_flowers", "new_year_combos", "new_year_gifts"]}
                      defaultNames={["New Year Cakes", "Festive Flowers", "Party Combos", "Special Gifts"]}
                      defaultTags={["Midnight Surprises", "Fresh Starts", "Joyful Kits", "Memorable Presents"]}
                      defaultImages={[
                        "https://images.unsplash.com/photo-1546272989-40c92939c6c2?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1482355348030-c3d6232d3bfa?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1512413914619-2166eb8ce429?auto=format&fit=crop&w=400&q=80",
                        "https://images.unsplash.com/photo-1511268559489-34b624eaf815?auto=format&fit=crop&w=400&q=80"
                      ]}
                      localConfig={localConfig}
                      setLocalConfig={setLocalConfig}
                      onAutoSaveConfig={(cfg, msg) => saveStoreConfigSafely(cfg, msg)}
                      onNotify={notifyAdmin}
                      accentColor="indigo"
                      products={products}
                    />
                  </div>

                  {/* CENTRAL POWER CONTROL: HOMEPAGE SECTION TOGGLES */}
                  <div className="bg-white rounded-3xl p-6 border border-slate-150 shadow-sm space-y-4">
                    <div className="flex items-center gap-2.5 border-b border-rose-50 pb-3 text-left">
                      <span className="text-xl">🛠️</span>
                      <div>
                        <h4 className="text-[11.5px] font-black uppercase tracking-wider text-slate-850">
                          Homepage Sections Display Configuration
                        </h4>
                        <span className="text-[9.5px] text-slate-400 font-bold">
                          Instantly show or hide any segment of the landing page
                          feed
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-left">
                      {[
                        {
                          flag: "showNewYear" as const,
                          label: "New Year Special",
                          icon: "🎆",
                        },
                        {
                          flag: "showRakhi" as const,
                          label: "Rakhi Special",
                          icon: "🪢",
                        },
                        {
                          flag: "showDewali" as const,
                          label: "Dewali Special",
                          icon: "🪔",
                        },
                        {
                          flag: "showHandCrafts" as const,
                          label: "Customise Hand Crafts",
                          icon: "✂️",
                        },
                        {
                          flag: "showPhotoToArt" as const,
                          label: "Photo to Art",
                          icon: "🎨",
                        },
                        {
                          flag: "showValentineDay" as const,
                          label: "Valentine Day Special",
                          icon: "💝",
                        },
                        {
                          flag: "showTeachersDay" as const,
                          label: "Teachers Day Special",
                          icon: "📝",
                        },
                        {
                          flag: "showMothersDay" as const,
                          label: "Mothers Day Special",
                          icon: "👩‍👧",
                        },
                        {
                          flag: "showFathersDay" as const,
                          label: "Fathers Day Special",
                          icon: "👨‍👦",
                        },
                        {
                          flag: "showXmasDay" as const,
                          label: "Christmas Special",
                          icon: "🎄",
                        },
                        {
                          flag: "showPremiumBestSellers" as const,
                          label: "Premium Best Sellers",
                          icon: "⚡",
                        },
                        {
                          flag: "showCustomCakeCategories" as const,
                          label: "Custom Cake Categories",
                          icon: "🍰",
                        },
                        {
                          flag: "showDecorationSection" as const,
                          label: "Decoration Categories",
                          icon: "🎈",
                        },
                        {
                          flag: "showPersonalisedBestSellers" as const,
                          label: "Personalised Best Sellers",
                          icon: "💖",
                        },
                        {
                          flag: "showCakesSection" as const,
                          label: "Cakes Products Feed",
                          icon: "🎂",
                        },
                        {
                          flag: "showCakeGallery" as const,
                          label: "Cake Gallery (Lookbook)",
                          icon: "🖼️",
                        },
                        {
                          flag: "showFlowersSection" as const,
                          label: "Flowers Feed",
                          icon: "🌸",
                        },
                        {
                          flag: "showGiftsSection" as const,
                          label: "Gifts & Combos Feed",
                          icon: "🎁",
                        },
                        {
                          flag: "showPlantsSection" as const,
                          label: "Plants Feed",
                          icon: "🌿",
                        },
                        {
                          flag: "showGiftsForHimHer" as const,
                          label: "Gifts for Him & Her Banners",
                          icon: "👫",
                        },
                        {
                          flag: "showAboutSection" as const,
                          label: "About Us Section",
                          icon: "📢",
                        },
                      ].map(({ flag, label, icon }) => {
                        const linkedCatId = SECTION_FLAG_TO_CATEGORY[flag];
                        const linkedCat = linkedCatId
                          ? categories.find((c) => c.id === linkedCatId)
                          : undefined;
                        const isLinkedCatHidden = linkedCat
                          ? linkedCat.isVisible === false ||
                            linkedCat.hidden === true
                          : false;
                        const isVisible =
                          localConfig?.[flag] !== false && !isLinkedCatHidden;
                        return (
                          <div
                            key={flag}
                            onClick={async () => {
                              if (!localConfig) return;
                              const nextVisible = !isVisible;
                              const newConfig = {
                                ...localConfig,
                                [flag]: nextVisible,
                              };
                              setLocalConfig(newConfig);
                              await saveStoreConfigSafely(
                                newConfig,
                                `${label} ${nextVisible ? "turned ON" : "hidden"} permanently!`,
                              );
                              const linkedCatId = SECTION_FLAG_TO_CATEGORY[flag];
                              if (linkedCatId && onUpdateCategory) {
                                const matchingCat = categories.find((c) => c.id === linkedCatId);
                                if (matchingCat) {
                                  void Promise.resolve(
                                    onUpdateCategory({
                                      ...matchingCat,
                                      isVisible: nextVisible,
                                      hidden: !nextVisible,
                                    }),
                                  ).catch(() => {});
                                }
                              }
                            }}
                            className={`p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer flex items-center justify-between select-none ${
                              isVisible
                                ? "bg-pink-50/25 border-pink-200 shadow-xs"
                                : "bg-slate-50 border-slate-200 opacity-60 hover:opacity-90 hover:border-slate-300"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="text-sm">{icon}</span>
                              <span className="text-[11px] font-extrabold text-slate-700">
                                {label}
                              </span>
                            </div>
                            <div
                              className={`w-8 h-4.5 rounded-full p-0.5 transition-colors duration-200 flex items-center ${isVisible ? "bg-pink-600 justify-end" : "bg-slate-300 justify-start"}`}
                            >
                              <div className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Special Events Layout Setup */}
                  <div className="bg-white rounded-3xl p-6 border border-slate-150 shadow-sm space-y-4">
                    <div className="flex items-center gap-2.5 border-b border-rose-50 pb-3 text-left">
                      <span className="text-xl">🔲</span>
                      <div>
                        <h4 className="text-[11.5px] font-black uppercase tracking-wider text-slate-850">
                          Special Events Layout Setup
                        </h4>
                        <span className="text-[9.5px] text-slate-400 font-bold">
                          Choose between Grid (multi-column) or Slider
                          (horizontal scroll) for special sections
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-left">
                      {[
                        {
                          layoutConf: "valentineDayLayout",
                          flag: "showValentineDay",
                          label: "Valentine Day Special",
                          icon: "💝",
                        },
                        {
                          layoutConf: "teachersDayLayout",
                          flag: "showTeachersDay",
                          label: "Teachers Day Special",
                          icon: "📝",
                        },
                        {
                          layoutConf: "mothersDayLayout",
                          flag: "showMothersDay",
                          label: "Mothers Day Special",
                          icon: "👩‍👧",
                        },
                        {
                          layoutConf: "fathersDayLayout",
                          flag: "showFathersDay",
                          label: "Fathers Day Special",
                          icon: "👨‍👦",
                        },
                        {
                          layoutConf: "xmasDayLayout",
                          flag: "showXmasDay",
                          label: "Christmas Special",
                          icon: "🎄",
                        },
                      ].map(({ layoutConf, flag, label, icon }) => {
                        const currentLayout =
                          localConfig?.[layoutConf as keyof StoreConfig] ||
                          (layoutConf === "valentineDayLayout"
                            ? "slider"
                            : "grid");
                        const isVisible =
                          localConfig?.[flag as keyof StoreConfig] !== false;

                        if (!isVisible) return null;

                        return (
                          <div
                            key={layoutConf}
                            className="p-3 rounded-2xl border border-slate-200 flex flex-col gap-2"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-sm">{icon}</span>
                              <span className="text-[10px] font-extrabold text-slate-700">
                                {label}
                              </span>
                            </div>
                            <div className="flex items-center bg-slate-100 rounded-lg p-1 mt-1 shrink-0">
                              <button
                                onClick={() => {
                                  if (localConfig) {
                                    const newConfig = {
                                      ...localConfig,
                                      [layoutConf]: "grid",
                                    };
                                    setLocalConfig(newConfig);
                                    saveStoreConfigSafely(newConfig, "Layout updated to Grid!");
                                  }
                                }}
                                className={`flex-1 py-1.5 text-[9px] font-bold rounded-md transition-all ${currentLayout === "grid" ? "bg-white shadow-sm text-pink-600" : "text-slate-500 hover:bg-white/50"}`}
                              >
                                Grid
                              </button>
                              <button
                                onClick={() => {
                                  if (localConfig) {
                                    const newConfig = {
                                      ...localConfig,
                                      [layoutConf]: "slider",
                                    };
                                    setLocalConfig(newConfig);
                                    saveStoreConfigSafely(newConfig, "Layout updated to Slider!");
                                  }
                                }}
                                className={`flex-1 py-1.5 text-[9px] font-bold rounded-md transition-all ${currentLayout === "slider" ? "bg-white shadow-sm text-pink-600" : "text-slate-500 hover:bg-white/50"}`}
                              >
                                Slider
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Reordering Sections Container */}
                  <div className="bg-white rounded-3xl p-6 border border-slate-150 shadow-sm space-y-4 text-left">
                    <div className="flex items-center gap-2.5 border-b border-rose-50 pb-3">
                      <span className="text-xl">↕️</span>
                      <div>
                        <h4 className="text-[11.5px] font-black uppercase tracking-wider text-slate-850">
                          Homepage Sections Serial-Wise Ordering
                        </h4>
                        <span className="text-[9.5px] text-slate-400 font-bold">
                          Rearrange sections to change their appearance order on
                          the website. Use Up/Down buttons.
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 max-w-xl text-left">
                      {(() => {
                        const defaultSectionListOrder = [
                          {
                            id: "new_year",
                            label: "New Year Special",
                            icon: "🎆",
                          },
                          {
                            id: "rakhi",
                            label: "Rakhi Categories",
                            icon: "🪢",
                          },
                          {
                            id: "dewali",
                            label: "Dewali Categories",
                            icon: "🪔",
                          },
                          {
                            id: "hand_crafts",
                            label: "Hand Crafts Categories",
                            icon: "✂️",
                          },
                          {
                            id: "photo_to_art",
                            label: "Photo to Art Categories",
                            icon: "🎨",
                          },
                          {
                            id: "valentine_day",
                            label: "Valentine Day Special",
                            icon: "💝",
                          },
                          {
                            id: "teachers_day",
                            label: "Teachers Day Special",
                            icon: "📝",
                          },
                          {
                            id: "mothers_day",
                            label: "Mothers Day Special",
                            icon: "👩‍👧",
                          },
                          {
                            id: "fathers_day",
                            label: "Fathers Day Special",
                            icon: "👨‍👦",
                          },
                          {
                            id: "xmas",
                            label: "Christmas Special",
                            icon: "🎄",
                          },
                          {
                            id: "premium_bestsellers",
                            label: "Premium Best Sellers",
                            icon: "⚡",
                          },
                          {
                            id: "custom_cake_categories",
                            label: "Custom Cake Categories",
                            icon: "🍰",
                          },
                          {
                            id: "decoration",
                            label: "Decoration Categories",
                            icon: "🎈",
                          },
                          {
                            id: "personalised_bestsellers",
                            label: "Personalised Best Sellers",
                            icon: "💖",
                          },
                          { id: "cakes", label: "Cakes Feed", icon: "🎂" },
                          {
                            id: "gallery",
                            label: "Cake Gallery (Lookbook)",
                            icon: "🖼️",
                          },
                          { id: "flowers", label: "Flowers Feed", icon: "🌸" },
                          {
                            id: "gifts",
                            label: "Gifts & Combos Feed",
                            icon: "🎁",
                          },
                          { id: "plants", label: "Table Plants", icon: "🌿" },
                          {
                            id: "gifts_for_him_her",
                            label: "Gifts for Him & Her Banners",
                            icon: "👫",
                          },
                          {
                            id: "about",
                            label: "About Us Section",
                            icon: "📢",
                          },
                        ];

                        const rawSavedOrder =
                          localConfig?.homepageSectionsOrder || [];
                        const savedOrder =
                          rawSavedOrder.length > 0 && !rawSavedOrder.includes("decoration")
                            ? (() => {
                                const next = [...rawSavedOrder];
                                const cakeCatIdx = next.indexOf("custom_cake_categories");
                                if (cakeCatIdx !== -1) {
                                  next.splice(cakeCatIdx + 1, 0, "decoration");
                                } else {
                                  next.push("decoration");
                                }
                                return next;
                              })()
                            : rawSavedOrder;
                        const sortedDisplayList = Array.from(
                          new Set([
                            ...savedOrder.filter((id) =>
                              defaultSectionListOrder.some((d) => d.id === id),
                            ),
                            ...defaultSectionListOrder
                              .map((d) => d.id)
                              .filter((id) => !savedOrder.includes(id)),
                          ]),
                        ).map(
                          (id) =>
                            defaultSectionListOrder.find((d) => d.id === id)!,
                        );

                        const handleMoveSection = (
                          index: number,
                          direction: "up" | "down",
                        ) => {
                          if (!localConfig) return;
                          const nextList = sortedDisplayList.map(
                            (item) => item.id,
                          );
                          const temp = nextList[index];
                          if (direction === "up" && index > 0) {
                            nextList[index] = nextList[index - 1];
                            nextList[index - 1] = temp;
                          } else if (
                            direction === "down" &&
                            index < nextList.length - 1
                          ) {
                            nextList[index] = nextList[index + 1];
                            nextList[index + 1] = temp;
                          }
                          const newConfig = {
                            ...localConfig,
                            homepageSectionsOrder: nextList,
                          };
                          setLocalConfig(newConfig);
                          saveStoreConfigSafely(newConfig, "Section order saved permanently!");
                        };

                        return (
                          <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl bg-slate-50/50 overflow-hidden">
                            {sortedDisplayList.map((item, index) => {
                              const flagKey =
                                `show${item.id === "cakes" ? "CakesSection" : item.id === "gallery" ? "CakeGallery" : item.id === "flowers" ? "FlowersSection" : item.id === "premium_bestsellers" ? "PremiumBestSellers" : item.id === "custom_cake_categories" ? "CustomCakeCategories" : item.id === "decoration" ? "DecorationSection" : item.id === "personalised_bestsellers" ? "PersonalisedBestSellers" : item.id === "gifts" ? "GiftsSection" : item.id === "plants" ? "PlantsSection" : item.id === "gifts_for_him_her" ? "GiftsForHimHer" : item.id === "new_year" ? "NewYear" : item.id === "rakhi" ? "Rakhi" : item.id === "dewali" ? "Dewali" : item.id === "hand_crafts" ? "HandCrafts" : item.id === "photo_to_art" ? "PhotoToArt" : item.id === "valentine_day" ? "ValentineDay" : item.id === "teachers_day" ? "TeachersDay" : item.id === "mothers_day" ? "MothersDay" : item.id === "fathers_day" ? "FathersDay" : item.id === "xmas" ? "XmasDay" : "AboutSection"}` as keyof StoreConfig;
                              const linkedCat = categories.find(
                                (c) => c.id === item.id,
                              );
                              const isLinkedCatHidden = linkedCat
                                ? linkedCat.isVisible === false ||
                                  linkedCat.hidden === true
                                : false;
                              const isVisible =
                                localConfig?.[flagKey] !== false &&
                                !isLinkedCatHidden;
                              return (
                                <div
                                  key={item.id}
                                  className="flex items-center justify-between p-3 bg-white/85 hover:bg-white transition-colors"
                                >
                                  <div className="flex items-center gap-3">
                                    <span className="text-[10px] font-black font-mono text-slate-350 w-4 block text-center">
                                      {index + 1}
                                    </span>
                                    <span className="text-sm select-none">
                                      {item.icon}
                                    </span>
                                    <div className="flex flex-col">
                                      <span className="text-[11px] font-black text-slate-800">
                                        {item.label}
                                      </span>
                                      <span
                                        className={`text-[8.5px] font-bold uppercase ${isVisible ? "text-pink-600" : "text-slate-400"}`}
                                      >
                                        {isVisible
                                          ? "Active & Visible"
                                          : "Disabled / Hidden"}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={index === 0}
                                      onClick={() =>
                                        handleMoveSection(index, "up")
                                      }
                                      className={`p-1 rounded-lg border border-slate-150 transition-colors cursor-pointer select-none ${
                                        index === 0
                                          ? "text-slate-300 bg-slate-50 border-slate-100 cursor-not-allowed"
                                          : "text-slate-600 hover:bg-rose-50 bg-white border-slate-200"
                                      }`}
                                    >
                                      <ChevronUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={
                                        index === sortedDisplayList.length - 1
                                      }
                                      onClick={() =>
                                        handleMoveSection(index, "down")
                                      }
                                      className={`p-1 rounded-lg border border-slate-150 transition-colors cursor-pointer select-none ${
                                        index === sortedDisplayList.length - 1
                                          ? "text-slate-300 bg-slate-50 border-slate-100 cursor-not-allowed"
                                          : "text-slate-600 hover:bg-rose-50 bg-white border-slate-200"
                                      }`}
                                    >
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Social Media Config Container */}
                  <div className="bg-white rounded-3xl p-6 border border-slate-150 shadow-sm space-y-4 text-left">
                    <div className="flex items-center justify-between gap-2.5 border-b border-rose-50 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xl">🌐</span>
                        <div>
                          <h4 className="text-[11.5px] font-black uppercase tracking-wider text-slate-850">
                            Social Media & Links Integration
                          </h4>
                          <span className="text-[9.5px] text-slate-400 font-bold">
                            Configure external links that will appear in the
                            footer. Empty fields will be hidden.
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (localConfig) {
                            void saveStoreConfigSafely(
                              localConfig,
                              "Social media links saved permanently to Firebase!",
                            );
                          }
                        }}
                        className="px-4 py-1.5 bg-slate-900 hover:bg-black text-white text-[10px] font-black uppercase rounded-xl cursor-pointer shrink-0 transition"
                      >
                        Save Social Links
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {[
                        {
                          key: "instagram",
                          label: "Instagram URL",
                          placeholder: "https://instagram.com/...",
                        },
                        {
                          key: "facebook",
                          label: "Facebook URL",
                          placeholder: "https://facebook.com/...",
                        },
                        {
                          key: "youtube",
                          label: "YouTube URL",
                          placeholder: "https://youtube.com/...",
                        },
                        {
                          key: "twitter",
                          label: "Twitter (X) URL",
                          placeholder: "https://twitter.com/...",
                        },
                        {
                          key: "linkedin",
                          label: "LinkedIn URL",
                          placeholder: "https://linkedin.com/in/...",
                        },
                        {
                          key: "whatsapp",
                          label: "WhatsApp URL",
                          placeholder: "https://wa.me/...",
                        },
                        {
                          key: "pinterest",
                          label: "Pinterest URL",
                          placeholder: "https://pinterest.com/...",
                        },
                      ].map((item) => (
                        <div key={item.key} className="space-y-1.5">
                          <label className="text-[10px] text-slate-500 font-extrabold uppercase block">
                            {item.label}
                          </label>
                          <input
                            type="text"
                            placeholder={item.placeholder}
                            value={
                              localConfig?.socialLinks?.[
                                item.key as keyof typeof localConfig.socialLinks
                              ] || ""
                            }
                            onChange={(e) => {
                              if (localConfig) {
                                setLocalConfig({
                                  ...localConfig,
                                  socialLinks: {
                                    ...(localConfig.socialLinks || {}),
                                    [item.key]: e.target.value,
                                  },
                                });
                              }
                            }}
                            className="w-full text-xs font-mono px-3 py-2 border border-slate-200 rounded-xl focus:border-pink-500 focus:ring-1 focus:ring-pink-500 bg-slate-50 placeholder-slate-300"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="bg-white border border-slate-150 rounded-3xl p-4 flex items-center justify-between shadow-sm">
                    <p className="text-[10px] text-slate-400 font-semibold leading-snug">
                      Validate that your revisions are fully intact. Revisions
                      rewrite layout arrays permanently in Firestore.
                    </p>
                    <button
                      onClick={() => {
                        if (localConfig) {
                          saveStoreConfigSafely(
                            localConfig,
                            "All Store Customizer settings & images saved permanently to Firebase!",
                          );
                        }
                      }}
                      className="px-6 py-3 bg-pink-600 hover:bg-pink-700 text-white text-xs font-black uppercase rounded-2xl tracking-wide cursor-pointer shadow-lg shadow-pink-600/20 duration-200 transition-all active:scale-98 shrink-0"
                    >
                      Save Configuration Database
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 10: REVIEWS MANAGER PANEL */}
              {activeTab === "reviews" && (
                <div className="space-y-6 max-w-5xl">
                  {/* Header Intro Banner */}
                  <div className="bg-slate-900 text-white rounded-3xl p-6 relative overflow-hidden shadow-lg shadow-slate-900/10">
                    <div className="relative z-10 space-y-1.5 p-1">
                      <span className="text-[9px] bg-pink-600 font-extrabold px-2 py-0.5 rounded tracking-widest block w-fit">
                        CATEGORY REVIEWS
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
                        Client Testimonials
                      </h2>
                      <p className="text-slate-300 text-xs max-w-lg leading-relaxed font-semibold">
                        Edit the default 4 reviews shown under each product. You
                        can update names, star ratings, and the text of the
                        reviews per category.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl p-5 border border-slate-200">
                    <div className="flex flex-col gap-5">
                      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                        <div className="flex flex-col gap-2 flex-1">
                          <label className="text-xs font-black text-slate-800 uppercase">
                            Select Category to Edit Reviews
                          </label>
                          <select
                            value={reviewSelectedCategory}
                            onChange={(e) =>
                              setReviewSelectedCategory(e.target.value)
                            }
                            className="w-full sm:w-2/3 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold text-slate-800 outline-none"
                          >
                            <option value="default">
                              ⭐ Default Reviews (Fallback)
                            </option>
                            {categories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                📁 {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (localConfig) {
                              void saveStoreConfigSafely(
                                localConfig,
                                "Category reviews saved permanently to Firebase!",
                              );
                            }
                          }}
                          className="px-5 py-2.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-black uppercase rounded-xl cursor-pointer shadow-sm transition shrink-0"
                        >
                          Save Reviews to Firebase
                        </button>
                      </div>

                      <div className="space-y-6">
                        {(
                          localConfig?.categoryReviews?.[
                            reviewSelectedCategory
                          ] ||
                          localConfig?.categoryReviews?.["default"] ||
                          []
                        ).map((rev, idx) => (
                          <div
                            key={idx}
                            className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3 relative"
                          >
                            <h4 className="text-xs font-black text-slate-800">
                              Review {idx + 1}
                            </h4>
                            <div className="grid grid-cols-2 gap-3">
                              <input
                                type="text"
                                value={rev.name}
                                onChange={(e) => {
                                  if (!localConfig) return;
                                  const existingReviews =
                                    localConfig.categoryReviews || { default: [] };
                                  const sourceList =
                                    existingReviews[reviewSelectedCategory] ||
                                    existingReviews["default"] ||
                                    [];
                                  const nextCategoryList = sourceList.map((r, rIdx) =>
                                    rIdx === idx ? { ...r, name: e.target.value } : { ...r },
                                  );
                                  setLocalConfig({
                                    ...localConfig,
                                    categoryReviews: {
                                      ...existingReviews,
                                      [reviewSelectedCategory]: nextCategoryList,
                                    },
                                  });
                                }}
                                className="bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold text-slate-800 w-full"
                                placeholder="Reviewer Name"
                              />
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold">
                                  Rating:
                                </span>
                                <input
                                  type="number"
                                  min="1"
                                  max="5"
                                  value={rev.rating}
                                  onChange={(e) => {
                                    if (!localConfig) return;
                                    let val = parseInt(e.target.value) || 5;
                                    val = Math.max(1, Math.min(5, val));
                                    const existingReviews =
                                      localConfig.categoryReviews || { default: [] };
                                    const sourceList =
                                      existingReviews[reviewSelectedCategory] ||
                                      existingReviews["default"] ||
                                      [];
                                    const nextCategoryList = sourceList.map((r, rIdx) =>
                                      rIdx === idx ? { ...r, rating: val } : { ...r },
                                    );
                                    setLocalConfig({
                                      ...localConfig,
                                      categoryReviews: {
                                        ...existingReviews,
                                        [reviewSelectedCategory]: nextCategoryList,
                                      },
                                    });
                                  }}
                                  className="bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold text-slate-800 w-20"
                                />
                              </div>
                            </div>
                            <textarea
                              value={rev.text}
                              onChange={(e) => {
                                if (!localConfig) return;
                                const existingReviews =
                                  localConfig.categoryReviews || { default: [] };
                                const sourceList =
                                  existingReviews[reviewSelectedCategory] ||
                                  existingReviews["default"] ||
                                  [];
                                const nextCategoryList = sourceList.map((r, rIdx) =>
                                  rIdx === idx ? { ...r, text: e.target.value } : { ...r },
                                );
                                setLocalConfig({
                                  ...localConfig,
                                  categoryReviews: {
                                    ...existingReviews,
                                    [reviewSelectedCategory]: nextCategoryList,
                                  },
                                });
                              }}
                              className="bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold text-slate-800 w-full resize-none h-20"
                              placeholder="Review Text"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 9: RIDERS / DELIVERY PARTNERS PANEL */}
              {activeTab === "riders" && (
                <div className="space-y-6 max-w-5xl">
                  {/* Header Intro Banner */}
                  <div className="bg-slate-900 text-white rounded-3xl p-6 relative overflow-hidden shadow-lg shadow-slate-900/10">
                    <div className="relative z-10 space-y-1.5 p-1">
                      <span className="text-[9px] bg-pink-600 font-extrabold px-2 py-0.5 rounded tracking-widest block w-fit">
                        RIDERS REGISTRY
                      </span>
                      <h3 className="text-sm font-black text-white uppercase tracking-tight">
                        Manage Delivery Partners
                      </h3>
                      <p className="text-[10.5px] text-slate-350 leading-relaxed font-semibold">
                        View current registered delivery agents who can receive
                        orders. You can delete or clean up obsolete accounts or
                        incorrect entries immediately.
                      </p>
                    </div>
                  </div>

                  {/* Riders List Card */}
                  <div className="bg-white rounded-3xl p-5 border border-slate-150 space-y-4 shadow-sm">
                    <div className="flex items-center gap-2 border-b border-slate-50 pb-3">
                      <span className="text-lg">🛵</span>
                      <div>
                        <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-800">
                          Rider Access List ({riders.length})
                        </h4>
                        <span className="text-[9px] text-slate-400 font-bold">
                          Agents who login inside Delivery Module appear here
                          and can be assigned orders
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                      {riders.length === 0 ? (
                        <div className="py-12 text-center text-slate-400 font-mono text-[10.5px]">
                          No delivery partners registered yet. Let riders
                          register via the Delivery Panel module.
                        </div>
                      ) : (
                        riders.map((rider) => (
                          <div
                            key={rider.id}
                            className="p-3.5 border border-slate-100 rounded-2xl bg-slate-50/50 flex items-center justify-between gap-4 hover:border-slate-200 transition-colors"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="bg-slate-950 text-white font-black text-[9px] font-mono px-1.5 py-0.5 rounded uppercase tracking-wider leading-none">
                                  {rider.type || "DEFAULT"}
                                </span>
                                <span className="text-xs font-black text-slate-850">
                                  {rider.name}
                                </span>
                              </div>
                              <div className="text-[10px] space-y-0.5 text-slate-450 font-semibold font-mono">
                                {rider.email && (
                                  <div>
                                    <span className="text-slate-400">
                                      Gmail:
                                    </span>{" "}
                                    {rider.email}
                                  </div>
                                )}
                                <div>
                                  <span className="text-slate-400">
                                    Rider ID:
                                  </span>{" "}
                                  {rider.id}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                if (onDeleteRider) {
                                  setConfirmModal({
                                    isOpen: true,
                                    title: "Delete Delivery Agent Access",
                                    message: `Are you sure you want to permanently revoke delivery partner status for "${rider.name}"? They will no longer see assigned orders.`,
                                    onConfirm: () => onDeleteRider(rider.id),
                                  });
                                } else {
                                  notifyAdmin(
                                    "error",
                                    "Rider deletion handler is not configured.",
                                  );
                                }
                              }}
                              className="p-2 border border-red-100 hover:bg-red-50 text-red-500 rounded-xl transition cursor-pointer shrink-0"
                              title="Delete Delivery Partner"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 11: SELLERS / MERCHANTS APPROVAL PANEL */}
              {activeTab === "sellers" && (
                <div className="space-y-6 max-w-5xl">
                  {/* Header Intro Banner */}
                  <div className="bg-slate-900 text-white rounded-3xl p-6 relative overflow-hidden shadow-lg shadow-slate-900/10">
                    <div className="relative z-10 space-y-1.5 p-1">
                      <span className="text-[9px] bg-pink-600 font-extrabold px-2 py-0.5 rounded tracking-widest block w-fit">
                        🏢 SELLER REGISTRATIONS
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-none pt-1">
                        Merchant Network Access
                      </h2>
                      <p className="text-xs text-slate-400 font-semibold max-w-2xl">
                        Review, approve, or reject third-party seller
                        applications.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 p-4.5 sm:p-5 rounded-2.5xl flex flex-col items-stretch space-y-4 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-slate-900 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <Store className="w-4 h-4 text-pink-600" />
                        <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider">
                          Submitted Applications
                        </h3>
                      </div>
                      <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search by Pincode..."
                          value={sellerSearchPincode}
                          onChange={(e) =>
                            setSellerSearchPincode(e.target.value)
                          }
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-all placeholder:text-slate-400"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      {sellers.filter(
                        (s) =>
                          !sellerSearchPincode ||
                          s.pincode?.includes(sellerSearchPincode),
                      ).length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 border border-slate-100 border-dashed rounded-xl">
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                            No applications found in the database.
                          </p>
                        </div>
                      ) : (
                        sellers
                          .filter(
                            (s) =>
                              !sellerSearchPincode ||
                              s.pincode?.includes(sellerSearchPincode),
                          )
                          .map((seller) => {
                            const dt = seller.createdAt?.toDate
                              ? seller.createdAt.toDate()
                              : seller.createdAt
                                ? new Date(seller.createdAt)
                                : new Date();
                            return (
                              <div
                                key={seller.id}
                                className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex flex-col sm:flex-row gap-4 justify-between transition hover:border-slate-300"
                              >
                                <div className="space-y-4 flex-1 p-2">
                                  <div className="flex flex-wrap items-center gap-3">
                                    <span
                                      className={`font-black text-[10px] sm:text-xs font-mono px-3 py-1 rounded-full uppercase tracking-widest leading-none border-2 shadow-sm ${seller.status === "Approved" ? "bg-green-100 text-green-800 border-green-300" : seller.status === "Rejected" ? "bg-red-100 text-red-800 border-red-300" : "bg-yellow-100 text-yellow-800 border-yellow-400 font-bold"}`}
                                    >
                                      {seller.status || "Pending"}
                                    </span>
                                    <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                                      {seller.businessName}
                                    </h3>
                                  </div>

                                  <div className="bg-slate-100 p-4 rounded-xl border border-slate-200">
                                    <h4 className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-widest">
                                      Selected Business Types
                                    </h4>
                                    {seller.businessTypes &&
                                    seller.businessTypes.length > 0 ? (
                                      <ul className="list-inside space-y-1.5 ml-1">
                                        {seller.businessTypes.map(
                                          (type: string, i: number) => (
                                            <li
                                              key={i}
                                              className="text-[13px] sm:text-sm font-black text-rose-600"
                                            >
                                              {seller.businessTypes.length >
                                              1 ? (
                                                <span className="text-slate-400 mr-2 font-bold">
                                                  {i + 1}.
                                                </span>
                                              ) : (
                                                ""
                                              )}
                                              {type}
                                            </li>
                                          ),
                                        )}
                                      </ul>
                                    ) : (
                                      <div className="text-[13px] sm:text-sm font-black text-rose-600 ml-1">
                                        {seller.businessType || "Not Specified"}
                                      </div>
                                    )}
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 mt-4">
                                    <div className="flex flex-col">
                                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-0.5">
                                        Owner Name
                                      </span>
                                      <span className="font-bold text-slate-800">
                                        {seller.ownerName}
                                      </span>
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-0.5">
                                        Contact Phone
                                      </span>
                                      <span className="font-bold text-slate-800">
                                        {seller.phone}{" "}
                                        {seller.altPhone && (
                                          <span className="text-slate-400 font-normal">
                                            | {seller.altPhone}
                                          </span>
                                        )}
                                      </span>
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-0.5">
                                        Email Address
                                      </span>
                                      <span className="font-bold text-slate-800">
                                        {seller.email}
                                      </span>
                                    </div>
                                    <div className="flex flex-col">
                                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-0.5">
                                        Location
                                      </span>
                                      <span className="font-bold text-slate-800">
                                        {seller.city} - {seller.pincode}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="text-sm text-slate-800 bg-white p-4 rounded-xl border-2 border-slate-50 shadow-sm mt-4">
                                    <div className="flex flex-col mb-3">
                                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
                                        Full Address
                                      </span>
                                      <span className="font-semibold text-slate-700 leading-relaxed">
                                        {seller.address}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap gap-x-8 gap-y-2 border-t border-slate-50 pt-3">
                                      <div className="flex flex-col">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                          PAN
                                        </span>
                                        <span className="font-mono font-bold text-slate-600 mt-0.5">
                                          {seller.panNumber || "N/A"}
                                        </span>
                                      </div>
                                      <div className="flex flex-col">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                          Aadhar
                                        </span>
                                        <span className="font-mono font-bold text-slate-600 mt-0.5">
                                          {seller.aadharNumber || "N/A"}
                                        </span>
                                      </div>
                                      <div className="flex flex-col">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                          FSSAI License
                                        </span>
                                        <span className="font-mono font-bold text-slate-600 mt-0.5">
                                          {seller.fssaiLicense || "N/A"}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  {(seller.bankAccountName ||
                                    seller.bankAccountNumber ||
                                    seller.ifscCode) && (
                                    <div className="text-sm text-slate-800 bg-white p-4 rounded-xl border-2 border-slate-50 shadow-sm mt-4">
                                      <div className="flex flex-col mb-1">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
                                          Bank Details
                                        </span>
                                      </div>
                                      <div className="flex flex-wrap gap-x-8 gap-y-3">
                                        <div className="flex flex-col">
                                          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                            Account Name
                                          </span>
                                          <span className="font-bold text-slate-700 mt-0.5">
                                            {seller.bankAccountName || "N/A"}
                                          </span>
                                        </div>
                                        <div className="flex flex-col">
                                          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                            Account Number
                                          </span>
                                          <span className="font-mono font-bold text-slate-700 mt-0.5">
                                            {seller.bankAccountNumber || "N/A"}
                                          </span>
                                        </div>
                                        <div className="flex flex-col">
                                          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                            IFSC Code
                                          </span>
                                          <span className="font-mono font-bold text-slate-700 mt-0.5">
                                            {seller.ifscCode || "N/A"}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                  <div className="flex gap-4 items-center text-[11px] text-slate-400 font-mono mt-4 ml-1">
                                    <span>
                                      Applied:{" "}
                                      <strong className="text-slate-500">
                                        {dt.toLocaleDateString()}
                                      </strong>
                                    </span>
                                    <span className="text-slate-300">|</span>
                                    <span>ID: {seller.id}</span>
                                  </div>
                                </div>

                                <div className="flex sm:flex-col items-center justify-end gap-2 shrink-0">
                                  {seller.status === "Pending" && (
                                    <>
                                      <button
                                        onClick={() => {
                                          saveSellerToFirestore({
                                            ...seller,
                                            status: "Approved",
                                          });
                                        }}
                                        className="p-2 border border-emerald-100 hover:bg-emerald-50 text-emerald-600 rounded-xl transition cursor-pointer text-[10px] font-black uppercase tracking-wider shadow-sm flex-1 sm:flex-none text-center"
                                      >
                                        Approve
                                      </button>
                                      <button
                                        onClick={() => {
                                          setConfirmModal({
                                            isOpen: true,
                                            title: "Reject Seller",
                                            message: `Are you sure you want to reject the application for ${seller.businessName}?`,
                                            onConfirm: () => {
                                              saveSellerToFirestore({
                                                ...seller,
                                                status: "Rejected",
                                              });
                                            },
                                          });
                                        }}
                                        className="p-2 border border-orange-100 hover:bg-orange-50 text-orange-600 rounded-xl transition cursor-pointer text-[10px] font-black uppercase tracking-wider shadow-sm flex-1 sm:flex-none text-center"
                                      >
                                        Reject
                                      </button>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmModal({
                                        isOpen: true,
                                        title: "Delete Application",
                                        message: `Are you sure you want to permanently delete the application for "${seller.businessName}"?`,
                                        onConfirm: () =>
                                          deleteSellerFromFirestore(seller.id),
                                      });
                                    }}
                                    className="p-2 border border-red-100 hover:bg-red-50 text-red-500 rounded-xl transition cursor-pointer shrink-0 mt-auto"
                                    title="Delete Seller Application"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Actions Bottom Bar (Keeps layout structure clean) */}
            <div className="bg-slate-100 px-5 py-4 border-t border-slate-200 flex items-center justify-between shrink-0">
              <span className="text-[9.5px] font-black text-rose-600 uppercase tracking-widest font-mono">
                Rocx Cakes
              </span>
              <button
                onClick={onClose}
                className="py-2.5 px-6 bg-slate-900 hover:bg-black text-white font-black uppercase text-[10px] tracking-wider rounded-xl cursor-pointer"
              >
                Close Control Center
              </button>
            </div>
          </>
        )}
      </div>

      {editingProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 text-left">
          <div
            className="absolute inset-0 bg-slate-950/70"
            onClick={() => setEditingProduct(null)}
          />
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 relative z-10 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                Edit Product Stock: {editingProduct.name}
              </h3>
              <button
                onClick={() => setEditingProduct(null)}
                className="text-slate-405 hover:text-slate-650 p-1 rounded-full hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1 text-xs">
              <div>
                <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      name: e.target.value,
                    })
                  }
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                  Product Picture
                </label>
                <div className="flex flex-col gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        try {
                          const base64 = await compressImageFile(
                            file,
                            800,
                            0.6,
                          );
                          if (editingProduct) {
                            setEditingProduct({
                              ...editingProduct,
                              image: base64,
                            });
                          }
                        } catch (err) {
                          console.error(
                            "Product edit image compression failed:",
                            err,
                          );
                          notifyAdmin(
                            "error",
                            "Image upload failed. The photo might be too large or unsupported (HEIC). Please try another photo.",
                          );
                        }
                      }
                    }}
                    className="text-xs text-slate-500 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer"
                  />
                  {editingProduct.image && (
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-white">
                      <img
                        src={editingProduct.image}
                        className="w-full h-full object-cover"
                        alt="Image preview"
                      />
                    </div>
                  )}
                  <input
                    type="text"
                    placeholder="Or paste web image URL instead"
                    value={
                      (editingProduct.image || "").startsWith("data:")
                        ? ""
                        : editingProduct.image || ""
                    }
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        image: cleanImageUrl(e.target.value),
                      })
                    }
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />

                  <label className="text-[10px] text-slate-400 font-extrabold uppercase block mt-3 mb-1">
                    Additional Gallery Images
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={async (e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        try {
                          const newBase64s = await Promise.all(
                            Array.from(e.target.files).map((file: any) =>
                              compressImageFile(file, 800, 0.6),
                            ),
                          );
                          if (editingProduct) {
                            setEditingProduct({
                              ...editingProduct,
                              images: [
                                ...(editingProduct.images || []),
                                ...newBase64s,
                              ],
                            });
                          }
                        } catch (err) {
                          console.error("Gallery compress fail:", err);
                        }
                      }
                    }}
                    className="text-xs text-slate-500 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer"
                  />
                  {editingProduct.images &&
                    editingProduct.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-1">
                        {editingProduct.images.map((img, idx) => (
                          <div
                            key={idx}
                            className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200"
                          >
                            <img
                              src={img}
                              className="w-full h-full object-cover"
                              alt="Gallery preview"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const newImages = [
                                  ...(editingProduct.images || []),
                                ];
                                newImages.splice(idx, 1);
                                setEditingProduct({
                                  ...editingProduct,
                                  images:
                                    newImages.length > 0
                                      ? newImages
                                      : undefined,
                                });
                              }}
                              className="absolute top-0 right-0 bg-red-500 text-white w-4 h-4 flex items-center justify-center text-[8px]"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                    Base Price (₹)
                  </label>
                  <input
                    type="number"
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                    Original Old Price (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 799"
                    value={editingProduct.originalPrice || ""}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        originalPrice: e.target.value
                          ? parseFloat(e.target.value)
                          : undefined,
                      })
                    }
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                    Unique Delivery Fee (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="Optional (e.g. 50)"
                    value={editingProduct.deliveryFee ?? ""}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        deliveryFee: e.target.value
                          ? parseFloat(e.target.value)
                          : undefined,
                      })
                    }
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 font-mono"
                  />
                </div>
                <div className="flex items-center gap-2 mt-4 ml-1">
                  <input
                    type="checkbox"
                    checked={!!editingProduct.isTwoHourDelivery}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        isTwoHourDelivery: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <label className="text-[10px] text-slate-600 font-extrabold uppercase cursor-pointer">
                    2 Hours Delivery
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                    Rating (1.0 to 5.0)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    placeholder="5.0"
                    value={editingProduct.rating || ""}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        rating: parseFloat(e.target.value) || 5.0,
                      })
                    }
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                  Description (Preserves line-breaks exactly)
                </label>
                <textarea
                  placeholder="Enter detailed description, flavor notes, etc..."
                  value={editingProduct.description || ""}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      description: e.target.value,
                    })
                  }
                  rows={3}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-850 focus:outline-none focus:ring-1 focus:ring-pink-500"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                  About Product (Optional)
                </label>
                <textarea
                  placeholder="Enter About Product details..."
                  value={editingProduct.aboutProduct || ""}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      aboutProduct: e.target.value,
                    })
                  }
                  rows={3}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-850 focus:outline-none focus:ring-1 focus:ring-pink-500"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                  Delivery & Care (Optional)
                </label>
                <textarea
                  placeholder="Enter Delivery and care instructions..."
                  value={editingProduct.deliveryCare || ""}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      deliveryCare: e.target.value,
                    })
                  }
                  rows={3}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-850 focus:outline-none focus:ring-1 focus:ring-pink-500"
                />
              </div>

              <div>
                <label className="text-[10px] text-pink-600 font-extrabold uppercase block mb-1">
                  Admin Note / Delivery Message (Shows in Product Detail &
                  Checkout)
                </label>
                <textarea
                  placeholder="E.g. Delivery of this specific cake takes 3-4 hours of baking time."
                  value={editingProduct.adminNote || ""}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      adminNote: e.target.value,
                    })
                  }
                  rows={2}
                  className="w-full p-2.5 bg-pink-50/20 border border-pink-100 rounded-xl text-xs font-semibold text-pink-950 placeholder-pink-300 focus:outline-none focus:ring-1 focus:ring-pink-500"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-2xl flex items-center justify-between">
                <div>
                  <label className="text-[10px] text-slate-700 font-extrabold uppercase block mb-0.5">
                    Enable Customize Photo Upload
                  </label>
                  <span className="text-[9px] text-slate-400 font-bold block">
                    Let customers upload photos on details view
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={!!editingProduct.options?.hasPhotoUpload}
                  onChange={(e) => {
                    setEditingProduct({
                      ...editingProduct,
                      options: {
                        ...(editingProduct.options || {}),
                        hasPhotoUpload: e.target.checked,
                      },
                    });
                  }}
                  className="w-5 h-5 rounded border-slate-300 text-pink-600 focus:ring-pink-500 cursor-pointer"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-2xl flex items-center justify-between">
                <div>
                  <label className="text-[10px] text-slate-750 font-extrabold uppercase block mb-0.5">
                    Enable Name Customization (Write on Cake)
                  </label>
                  <span className="text-[9px] text-slate-400 font-bold block">
                    Allow customers to enter a name to print/write in checkout
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={!!editingProduct.options?.hasNameCustomization}
                  onChange={(e) => {
                    setEditingProduct({
                      ...editingProduct,
                      options: {
                        ...(editingProduct.options || {}),
                        hasNameCustomization: e.target.checked,
                      },
                    });
                  }}
                  className="w-5 h-5 rounded border-slate-300 text-pink-600 focus:ring-pink-500 cursor-pointer"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-2xl flex items-center justify-between">
                <div>
                  <label className="text-[10px] text-[#111827] font-extrabold uppercase block mb-0.5">
                    💖 Show in Personalised Best Sellers
                  </label>
                  <span className="text-[9px] text-slate-400 font-bold block">
                    Display in Personalised Best Sellers slider on homepage
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={!!editingProduct.isPersonalisedBestSeller}
                  onChange={(e) => {
                    setEditingProduct({
                      ...editingProduct,
                      isPersonalisedBestSeller: e.target.checked,
                    });
                  }}
                  className="w-5 h-5 rounded border-slate-300 text-pink-600 focus:ring-pink-500 cursor-pointer"
                />
              </div>

              <div className="p-3 bg-rose-50/70 border border-rose-200/80 rounded-2xl flex items-center justify-between">
                <div>
                  <label className="text-[10px] text-rose-900 font-extrabold uppercase block mb-0.5">
                    💖 Heart Shape Cake
                  </label>
                  <span className="text-[9px] text-rose-700 font-bold block">
                    Show this cake under Top Bar Cakes → Heart Shape Cakes
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.categories?.includes("heart_shape"))}
                  onChange={(e) => {
                    const currentCats = editingProduct.categories || [];
                    const nextCats = e.target.checked
                      ? Array.from(new Set([...currentCats, "heart_shape"]))
                      : currentCats.filter((c) => c !== "heart_shape");
                    const isCakeNow =
                      editingProduct.category === "cakes" ||
                      nextCats.includes("cakes") ||
                      nextCats.includes("heart_shape") ||
                      nextCats.includes("birthday_cakes") ||
                      nextCats.includes("anniversary_cakes");
                    const nextDefaultShape = e.target.checked
                      ? (!editingProduct.defaultShape || editingProduct.defaultShape === "Round"
                          ? "Heart Shape"
                          : editingProduct.defaultShape)
                      : (editingProduct.defaultShape === "Heart Shape"
                          ? undefined
                          : editingProduct.defaultShape);
                    setEditingProduct({
                      ...editingProduct,
                      categories: nextCats,
                      defaultShape: nextDefaultShape,
                      options: {
                        ...(editingProduct.options || {}),
                        hasWeightOptions: isCakeNow,
                        hasEgglessOption: isCakeNow,
                        hasMessageOption: editingProduct.options?.hasMessageOption ?? true,
                      },
                    });
                  }}
                  className="w-5 h-5 rounded border-rose-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                />
              </div>

              {(isCakeProduct(editingProduct) ||
                editingProduct.options?.hasWeightOptions ||
                editingProduct.options?.hasEgglessOption) && (
                <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-2xl space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[10px] text-slate-800 font-extrabold uppercase block">
                      🎂 Default Cake Shape (Shown in Image)
                    </label>
                    <span className="text-[9px] font-bold text-slate-400">
                      Auto = Round / Keyword
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          ...editingProduct,
                          defaultShape: undefined,
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                        !editingProduct.defaultShape
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Auto (Round)
                    </button>
                    {CAKE_SHAPES.map((shape) => (
                      <button
                        key={shape}
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            defaultShape: shape,
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                          editingProduct.defaultShape === shape
                            ? "bg-pink-600 text-white border-pink-600"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-pink-50"
                        }`}
                      >
                        {shape}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl flex items-center justify-between">
                <div>
                  <label className="text-[10px] text-amber-900 font-extrabold uppercase block mb-0.5">
                    🚫 Hide Product from Website (Unlisted)
                  </label>
                  <span className="text-[9px] text-amber-700 font-bold block">
                    Turn ON to completely hide this product from all website pages
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={!!editingProduct.isHidden}
                  onChange={(e) => {
                    setEditingProduct({
                      ...editingProduct,
                      isHidden: e.target.checked,
                    });
                  }}
                  className="w-5 h-5 rounded border-amber-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                  Primary Category (Optional)
                </label>
                <select
                  value={editingProduct.category}
                  onChange={(e) => {
                    const selected = e.target.value as CategoryID;
                    const updatedCategories = (
                      editingProduct.categories || []
                    ).filter((c) => c !== selected);
                    const isCakeNow =
                      selected === "cakes" ||
                      updatedCategories.includes("cakes");
                    const isPersonalisedNow =
                      selected === "personalized_gifts" ||
                      updatedCategories.includes("personalized_gifts");
                    setEditingProduct({
                      ...editingProduct,
                      category: selected,
                      categories: updatedCategories,
                      options: {
                        ...(editingProduct.options || {}),
                        hasWeightOptions: isCakeNow,
                        hasEgglessOption: isCakeNow,
                        hasMessageOption: true,
                        hasPhotoUpload: isPersonalisedNow,
                      },
                    });
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-850 focus:outline-none cursor-pointer"
                >
                  <option value="">None (Subcategory only)</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 p-3.5 bg-slate-50 border border-slate-200/60 rounded-2xl">
                <label className="text-[10px] text-slate-400 font-extrabold uppercase block mb-1">
                  Also Show in Secondary Categories (Optional)
                </label>
                <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto pr-1">
                  {allPossibleSecondaryCategories.map((cat) => {
                    if (cat.id === editingProduct.category) return null;
                    const secondaryList = editingProduct.categories || [];
                    const isChecked = secondaryList.includes(cat.id);
                    return (
                      <label
                        key={cat.id}
                        className="flex items-center gap-2 cursor-pointer select-none p-1 hover:bg-slate-200/40 rounded-lg"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            let nextList = [...secondaryList];
                            if (isChecked) {
                              nextList = nextList.filter((c) => c !== cat.id);
                            } else {
                              if (!nextList.includes(cat.id)) {
                                nextList.push(cat.id);
                              }
                            }
                            const isCakeNow =
                              editingProduct.category === "cakes" ||
                              nextList.includes("cakes") ||
                              nextList.includes("heart_shape") ||
                              nextList.includes("birthday_cakes") ||
                              nextList.includes("anniversary_cakes");
                            const isPersonalisedNow =
                              editingProduct.category ===
                                "personalized_gifts" ||
                              nextList.includes("personalized_gifts");
                            setEditingProduct({
                              ...editingProduct,
                              categories: nextList,
                              options: {
                                ...(editingProduct.options || {}),
                                hasWeightOptions: isCakeNow,
                                hasEgglessOption: isCakeNow,
                                hasMessageOption: true,
                                // photo upload for custom printed photo cakes or personalized gifts
                                hasPhotoUpload:
                                  isPersonalisedNow ||
                                  nextList.includes("photo_cake"),
                              },
                            });
                          }}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="font-semibold text-slate-700 text-[10.5px]">
                          {cat.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {editingProduct.options?.hasWeightOptions && (
                <div className="border border-indigo-100 bg-indigo-50/20 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-indigo-950 font-black uppercase tracking-wider block">
                      🎂 Custom Weight Prices Grid
                    </span>
                    <span className="text-[8px] bg-indigo-100 text-indigo-700 font-extrabold px-1.5 py-0.5 rounded tracking-widest block font-mono">
                      OVERWRITES MULTIPLIERS
                    </span>
                  </div>
                  <p className="text-[9.5px] text-slate-400 leading-normal font-semibold">
                    Define manual prices for each cake size individually. If
                    left empty, default weight multiplier calculations will
                    apply.
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    {Array.from(
                      new Set([
                        "0.5 Kg",
                        "1.0 Kg",
                        "1.5 Kg",
                        "2.0 Kg",
                        "2.5 Kg",
                        "3.0 Kg",
                        ...(editingProduct.allowedWeights || []),
                        ...Object.keys(editingProduct.weightPrices || {}),
                      ]),
                    ).map((wt) => {
                      // Get current manual price if exists, otherwise display empty (which triggers autocalculation fallback)
                      const currentVal =
                        editingProduct.weightPrices?.[wt] !== undefined
                          ? editingProduct.weightPrices[wt]
                          : "";

                      return (
                        <div key={wt} className="space-y-1">
                          <label className="text-[9px] text-slate-500 font-black font-mono block">
                            {wt} Price (₹)
                          </label>
                          <input
                            type="number"
                            placeholder="Autocalculated"
                            value={currentVal}
                            onChange={(e) => {
                              const val =
                                e.target.value === ""
                                  ? undefined
                                  : parseFloat(e.target.value);
                              const nextPrices = {
                                ...(editingProduct.weightPrices || {}),
                              };
                              if (val === undefined) {
                                delete nextPrices[wt];
                              } else {
                                nextPrices[wt] = val;
                              }
                              setEditingProduct({
                                ...editingProduct,
                                weightPrices: nextPrices,
                              });
                            }}
                            className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-black font-mono"
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-2 border-t border-indigo-100/30 pt-3.5 mt-2">
                    <span className="text-[10px] text-indigo-950 font-black uppercase tracking-wider block">
                      🎂 Visible Weights Selection (Optional)
                    </span>
                    <p className="text-[9.5px] text-slate-400 font-semibold leading-relaxed">
                      Select which weights will be shown for this cake product.
                      If left empty, all standard options (0.5 Kg to 3.0 Kg)
                      will be shown.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-1">
                      {Array.from(
                        new Set([
                          "0.5 Kg",
                          "1.0 Kg",
                          "1.5 Kg",
                          "2.0 Kg",
                          "2.5 Kg",
                          "3.0 Kg",
                          ...(editingProduct.allowedWeights || []),
                          ...Object.keys(editingProduct.weightPrices || {}),
                        ]),
                      ).map((wt) => {
                        const currentWeights =
                          editingProduct.allowedWeights || [];
                        const isChecked = currentWeights.includes(wt);
                        return (
                          <label
                            key={wt}
                            className="flex items-center gap-1.5 cursor-pointer select-none"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                const nextWeights = isChecked
                                  ? currentWeights.filter((w) => w !== wt)
                                  : [...currentWeights, wt];
                                setEditingProduct({
                                  ...editingProduct,
                                  allowedWeights:
                                    nextWeights.length > 0
                                      ? nextWeights
                                      : undefined,
                                });
                              }}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                            />
                            <span className="text-[10.5px] font-bold text-slate-700">
                              {wt}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1 pt-3 mt-3 border-t border-indigo-100/30">
                    <label className="text-[10px] text-slate-500 font-black uppercase tracking-wider block mb-1">
                      Add Additional Weight Size
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. 5.0 Kg"
                        value={editCustomWeightInput}
                        onChange={(e) =>
                          setEditCustomWeightInput(e.target.value)
                        }
                        className="flex-1 p-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const val = editCustomWeightInput.trim();
                          if (val) {
                            const newWs = editingProduct.allowedWeights
                              ? [...editingProduct.allowedWeights]
                              : [];
                            if (!newWs.includes(val)) {
                              newWs.push(val);
                            }
                            setEditingProduct({
                              ...editingProduct,
                              allowedWeights: newWs,
                            });
                            setEditCustomWeightInput("");
                          }
                        }}
                        className="px-3 py-2 bg-indigo-50 text-indigo-700 font-bold text-xs rounded-lg hover:bg-indigo-100"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center gap-2">
              <button
                onClick={() => setEditingProduct(null)}
                className="flex-1 py-2.5 text-slate-600 hover:bg-slate-50 bg-slate-105 text-xs font-black uppercase rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const ok = await runAsyncSave(
                    `Saving "${editingProduct.name}" to Firebase...`,
                    () =>
                      onUpdateProduct({
                        ...editingProduct,
                        image: cleanImageUrl(editingProduct.image || ""),
                      }),
                    `Product "${editingProduct.name}" updated permanently in Firebase!`,
                  );
                  if (ok) {
                    setEditingProduct(null);
                  }
                }}
                className="flex-1 py-2.5 text-white bg-pink-600 hover:bg-pink-700 text-xs font-black uppercase rounded-xl cursor-pointer shadow-lg shadow-pink-600/20"
              >
                Save Database
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RENDER DYNAMIC CONFIRM MODAL TO PREVENT IFRAME WINDOW.CONFIRM BLOCKS */}
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn font-sans">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-150 shadow-2xl space-y-4 animate-scaleUp">
            <div className="text-center space-y-2">
              <span className="text-3xl text-pink-500 block">⚠️</span>
              <h4 className="text-sm font-black uppercase tracking-wider text-slate-800 leading-none">
                {confirmModal.title}
              </h4>
              <p className="text-xs text-slate-500 font-bold leading-relaxed">
                {confirmModal.message}
              </p>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-2.5 bg-slate-55 hover:bg-slate-100 text-slate-650 text-xs font-black uppercase rounded-xl border border-slate-200 transition-colors cursor-pointer"
              >
                No, Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal(null);
                }}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase rounded-xl transition-colors shadow-lg shadow-red-600/20 cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
