import React, { useMemo, useState } from "react";
import { Search, Check, Plus } from "lucide-react";
import { Product, isCakeProduct } from "../types";
import HorizontalScrollRow from "./HorizontalScrollRow";

interface AdminVisualProductPickerProps {
  products: Product[];
  selectedIds: string[];
  onToggle: (productId: string) => void;
  title?: string;
  cakeOnlyDefault?: boolean;
  onRemoveId?: (productId: string) => void;
}

export default function AdminVisualProductPicker({
  products,
  selectedIds,
  onToggle,
  title = "Products",
  cakeOnlyDefault = false,
  onRemoveId,
}: AdminVisualProductPickerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyCakes, setOnlyCakes] = useState(cakeOnlyDefault);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (onlyCakes && !isCakeProduct(p)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q)
      );
    });
  }, [products, onlyCakes, searchQuery]);

  if (!products || products.length === 0) return null;

  return (
    <div className="pt-2 border-t border-slate-200/80 space-y-2.5 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-[9.5px] font-black text-slate-700 uppercase">
          Selected {title} ({selectedIds.length})
        </label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOnlyCakes(true)}
            className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase border cursor-pointer transition-colors ${
              onlyCakes
                ? "bg-pink-600 text-white border-pink-600"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            🎂 Cakes Only
          </button>
          <button
            type="button"
            onClick={() => setOnlyCakes(false)}
            className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase border cursor-pointer transition-colors ${
              !onlyCakes
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            All Items
          </button>
        </div>
      </div>

      {/* Selected chips */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto pr-1">
          {selectedIds.map((pId) => {
            const pObj = products.find((p) => p.id === pId);
            return (
              <span
                key={pId}
                className="inline-flex items-center gap-1 text-[9.5px] bg-pink-100 text-pink-800 font-bold px-2 py-0.5 rounded-lg border border-pink-200"
              >
                {pObj?.image && (
                  <img
                    src={pObj.image}
                    alt=""
                    className="w-4 h-4 rounded object-cover shrink-0"
                  />
                )}
                <span className="truncate max-w-[130px]">
                  {pObj ? `${pObj.name}${pObj.isHidden ? " (Hidden)" : ""}` : pId}
                </span>
                <button
                  type="button"
                  onClick={() => (onRemoveId ? onRemoveId(pId) : onToggle(pId))}
                  className="hover:text-red-700 font-extrabold ml-0.5 cursor-pointer"
                >
                  ×
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Search bar */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            onlyCakes
              ? "Search cakes by name..."
              : "Search products by name..."
          }
          className="w-full pl-8 pr-3 py-1.5 text-[11px] font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-pink-500"
        />
      </div>

      {/* Left-to-right visual product cards slider */}
      {visibleProducts.length === 0 ? (
        <div className="p-4 text-center bg-white border border-dashed border-slate-200 rounded-2xl text-[10px] font-bold text-slate-400">
          No matching {onlyCakes ? "cakes" : "products"} found.
        </div>
      ) : (
        <HorizontalScrollRow
          className="flex overflow-x-auto gap-2.5 pb-2 pt-1 px-0.5 scrollbar-hide snap-x"
          arrowSize="xs"
          hintClassName="mt-0"
        >
          {visibleProducts.map((p) => {
            const isAdded = selectedIds.includes(p.id);
            return (
              <div
                key={p.id}
                className={`flex-none w-[124px] snap-start rounded-2xl border p-1.5 flex flex-col justify-between transition-all ${
                  isAdded
                    ? "bg-pink-50/70 border-pink-400 shadow-xs"
                    : "bg-white border-slate-200 hover:border-pink-200"
                }`}
              >
                <div>
                  <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-100 mb-1.5">
                    <img
                      src={p.image || "/logo.png"}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      decoding="async"
                      draggable={false}
                      className="w-full h-full object-cover"
                    />
                    {p.isHidden && (
                      <span className="absolute top-1 left-1 bg-amber-500 text-white text-[7.5px] font-black px-1 py-0.5 rounded uppercase">
                        Hidden
                      </span>
                    )}
                    {isAdded && (
                      <span className="absolute top-1 right-1 bg-pink-600 text-white p-0.5 rounded-full shadow">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] font-extrabold text-slate-800 line-clamp-2 leading-tight min-h-[26px]">
                    {p.name}
                  </p>
                  <span className="text-[9.5px] font-black text-slate-900 block mt-0.5">
                    ₹{p.price}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onToggle(p.id)}
                  className={`mt-1.5 w-full py-1.5 rounded-xl text-[9.5px] font-black uppercase tracking-wide flex items-center justify-center gap-1 transition-all cursor-pointer ${
                    isAdded
                      ? "bg-pink-600 hover:bg-pink-700 text-white"
                      : "bg-slate-900 hover:bg-pink-600 text-white"
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-3 h-3 stroke-[3]" /> Added
                    </>
                  ) : (
                    <>
                      <Plus className="w-3 h-3 stroke-[3]" /> Add
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </HorizontalScrollRow>
      )}
    </div>
  );
}
