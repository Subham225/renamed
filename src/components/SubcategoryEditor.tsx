import React from "react";
import { Product, StoreConfig, StoreConfigItem, compressImageFile, cleanImageUrl } from "../types";
import AdminVisualProductPicker from "./AdminVisualProductPicker";

interface SubcategoryEditorProps {
  title: string;
  icon: string;
  description: string;
  configKey: keyof StoreConfig;
  defaultIds: string[];
  defaultNames: string[];
  defaultTags: string[];
  defaultImages: string[];
  localConfig: StoreConfig;
  setLocalConfig: (config: StoreConfig) => void;
  onAutoSaveConfig?: (config: StoreConfig, successMsg?: string) => Promise<void> | void;
  onNotify?: (type: "saving" | "success" | "error", text: string) => void;
  accentColor?: "pink" | "teal" | "indigo" | "blue" | "emerald" | "rose";
  products?: Product[];
  cakeOnlyDefault?: boolean;
}

export default function SubcategoryEditor({
  title,
  icon,
  description,
  configKey,
  defaultIds,
  defaultNames,
  defaultTags,
  defaultImages,
  localConfig,
  setLocalConfig,
  onAutoSaveConfig,
  onNotify,
  accentColor = "pink",
  products = [],
  cakeOnlyDefault = false,
}: SubcategoryEditorProps) {
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [isSavingGroup, setIsSavingGroup] = React.useState(false);
  const rawList = (localConfig[configKey] as StoreConfigItem[]) || [];
  const list = defaultIds.map((defId, idx) => {
    const existing = rawList[idx] || rawList.find((item) => item?.id === defId);
    return {
      id: defId,
      name: existing?.name || defaultNames[idx],
      image: existing?.image || defaultImages[idx] || "",
      tag: existing?.tag || defaultTags[idx],
      productIds: existing?.productIds || [],
    };
  });

  const colorClasses = {
    pink: {
      text: "text-pink-700",
      bg: "bg-pink-50",
      border: "border-pink-100",
      bgHover: "hover:bg-pink-100",
      btnBg: "bg-pink-50",
      btnHover: "hover:file:bg-pink-100",
      fileText: "file:text-pink-700",
      fileBg: "file:bg-pink-50",
    },
    teal: {
      text: "text-teal-700",
      bg: "bg-teal-50",
      border: "border-teal-100",
      bgHover: "hover:bg-teal-100",
      btnBg: "bg-teal-50",
      btnHover: "hover:file:bg-teal-100",
      fileText: "file:text-teal-700",
      fileBg: "file:bg-teal-50",
    },
    indigo: {
      text: "text-indigo-700",
      bg: "bg-indigo-50",
      border: "border-indigo-100",
      bgHover: "hover:bg-indigo-100",
      btnBg: "bg-indigo-50",
      btnHover: "hover:file:bg-indigo-100",
      fileText: "file:text-indigo-700",
      fileBg: "file:bg-indigo-50",
    },
    blue: {
      text: "text-blue-700",
      bg: "bg-blue-50",
      border: "border-blue-100",
      bgHover: "hover:bg-blue-100",
      btnBg: "bg-blue-50",
      btnHover: "hover:file:bg-blue-100",
      fileText: "file:text-blue-700",
      fileBg: "file:bg-blue-50",
    },
    emerald: {
      text: "text-emerald-700",
      bg: "bg-emerald-50",
      border: "border-emerald-100",
      bgHover: "hover:bg-emerald-100",
      btnBg: "bg-emerald-50",
      btnHover: "hover:file:bg-emerald-100",
      fileText: "file:text-emerald-700",
      fileBg: "file:bg-emerald-50",
    },
    rose: {
      text: "text-rose-700",
      bg: "bg-rose-50",
      border: "border-rose-100",
      bgHover: "hover:bg-rose-100",
      btnBg: "bg-rose-50",
      btnHover: "hover:file:bg-rose-100",
      fileText: "file:text-rose-700",
      fileBg: "file:bg-rose-50",
    },
  };

  const colors = colorClasses[accentColor];

  const buildConfigForUpdate = (
    index?: number,
    updates?: Partial<StoreConfigItem>,
  ): StoreConfig => {
    const nextList = list.map((item) => ({
      ...item,
      image: cleanImageUrl(item.image || ""),
    }));

    if (typeof index === "number" && updates) {
      if (!nextList[index]) {
        nextList[index] = {
          id: defaultIds[index],
          name: defaultNames[index],
          image: defaultImages[index] || "",
          tag: defaultTags[index],
          productIds: [],
        };
      }
      const cleanedUpdates = { ...updates };
      if (cleanedUpdates.image !== undefined) {
        cleanedUpdates.image = cleanImageUrl(cleanedUpdates.image);
      }
      nextList[index] = {
        ...nextList[index],
        id: defaultIds[index],
        ...cleanedUpdates,
      };
    }

    const newConfig: StoreConfig = { ...localConfig, [configKey]: nextList };
    if (configKey === "tastePickSubcategories") {
      newConfig.tastePickCategories = nextList.map((item) => {
        const existingCat = localConfig.tastePickCategories?.find((c) => c.id === item.id);
        return {
          id: item.id,
          name: item.name,
          image: cleanImageUrl(item.image),
          productIds: item.productIds?.length ? item.productIds : existingCat?.productIds || [],
        };
      });
    }
    return newConfig;
  };

  const updateItem = (index: number, updates: Partial<StoreConfigItem>) => {
    const newConfig = buildConfigForUpdate(index, updates);
    setLocalConfig(newConfig);
    return newConfig;
  };

  const handleSaveGroup = async () => {
    if (!onAutoSaveConfig) return;
    setIsSavingGroup(true);
    try {
      const sanitizedConfig = buildConfigForUpdate();
      setLocalConfig(sanitizedConfig);
      await onAutoSaveConfig(
        sanitizedConfig,
        `${title} saved permanently to Firebase!`,
      );
    } finally {
      setIsSavingGroup(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-150 space-y-4 shadow-sm">
      <div className="flex items-start justify-between gap-2 border-b border-slate-50 pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-lg shrink-0">{icon}</span>
          <div className="min-w-0">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-800">
              {title}
            </h4>
            <span className="text-[9px] text-slate-400 font-bold block">
              {description}
            </span>
          </div>
        </div>
        {onAutoSaveConfig && (
          <button
            type="button"
            disabled={isSavingGroup}
            onClick={handleSaveGroup}
            className="px-3 py-1.5 bg-slate-900 hover:bg-black text-white text-[9.5px] font-black uppercase rounded-xl shrink-0 cursor-pointer transition disabled:opacity-50"
          >
            {isSavingGroup ? "Saving..." : "Save Group"}
          </button>
        )}
      </div>
      {uploadError && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center justify-between gap-2">
          <span>{uploadError}</span>
          <button type="button" onClick={() => setUploadError(null)} className="text-rose-500 hover:text-rose-700 font-black px-1">×</button>
        </div>
      )}
      <div className="space-y-4 max-h-[365px] overflow-y-auto pr-1">
        {defaultIds.map((_, index) => {
          const item = list[index] || {
            id: defaultIds[index],
            name: defaultNames[index],
            image: "",
            tag: defaultTags[index],
            productIds: [],
          };
          return (
            <div
              key={index}
              className="p-3 border border-slate-100 rounded-2xl bg-slate-50/50 space-y-2.5"
            >
              <div className="flex items-center justify-between border-b border-slate-100/50 pb-1.5 mb-1 bg-white/70 p-1 px-2 rounded-lg">
                <span className={`text-[9.5px] ${colors.text} font-black uppercase tracking-wider font-mono`}>
                  Card #{index + 1}
                </span>
                <span className={`text-[8px] ${colors.bg} ${colors.text} font-black px-1.5 py-0.5 rounded tracking-wide font-mono`}>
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
                    onChange={(e) => updateItem(index, { name: e.target.value })}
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
                    onChange={(e) => updateItem(index, { tag: e.target.value })}
                    className="w-full text-xs font-semibold p-2 bg-white border border-slate-150 rounded-lg"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] text-slate-500 font-bold block">
                  Card visual image backdrop source
                </label>
                <div className="flex items-center gap-2">
                  <div className={`w-10 h-10 rounded-lg ${colors.bg} border border-slate-100 overflow-hidden shrink-0`}>
                    <img
                      src={
                        item.image ||
                        defaultImages[index] ||
                        "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=400&q=80"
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
                      onChange={(e) => updateItem(index, { image: e.target.value })}
                      className="w-full text-[9px] font-mono p-1.5 bg-white border border-slate-155 rounded-md"
                    />
                    <div className="pt-1">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const inputEl = e.target;
                          if (inputEl.files && inputEl.files[0]) {
                            const file = inputEl.files[0];
                            try {
                              setUploadError(null);
                              const base64 = await compressImageFile(file, 480, 0.55);
                              const nextCfg = updateItem(index, { image: base64 });
                              if (onAutoSaveConfig) {
                                await onAutoSaveConfig(
                                  nextCfg,
                                  `${title} (#${index + 1}) image uploaded & saved permanently to Firebase!`,
                                );
                              }
                            } catch (err) {
                              console.error(
                                "Subcategory image compression failed:",
                                err
                              );
                              const errMsg = "Failed to process image. Try a smaller JPG/PNG file.";
                              setUploadError(errMsg);
                              onNotify?.("error", errMsg);
                            } finally {
                              inputEl.value = "";
                            }
                          }
                        }}
                        className={`w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-[9px] file:font-extrabold file:uppercase ${colors.fileBg} ${colors.fileText} ${colors.btnHover} cursor-pointer`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Product Selector for specific products under this subcategory */}
              {products.length > 0 && (
                <AdminVisualProductPicker
                  products={products}
                  selectedIds={item.productIds || []}
                  title={`for "${item.name}"`}
                  cakeOnlyDefault={
                    cakeOnlyDefault ||
                    configKey === "tastePickSubcategories" ||
                    configKey === "cakeSubcategories"
                  }
                  onToggle={(productId) => {
                    const currentPids = item.productIds || [];
                    const isChecked = currentPids.includes(productId);
                    const nextPids = isChecked
                      ? currentPids.filter((id) => id !== productId)
                      : [...currentPids, productId];
                    updateItem(index, { productIds: nextPids });
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
