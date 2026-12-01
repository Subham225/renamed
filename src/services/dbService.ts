import { 
  collection, 
  doc, 
  getDoc,
  getDocs, 
  getDocFromServer,
  getDocsFromServer,
  setDoc, 
  deleteDoc, 
  updateDoc,
  query,
  onSnapshot
} from 'firebase/firestore';
import { db } from '../firebase';
import { Product, Coupon, Slide, GalleryItem, StoreConfig, Category, compressBase64String, cleanImageUrl } from '../types';
import { PRODUCTS, CATEGORIES } from '../data';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate Firebase Connection on boot
export async function testFirebaseConnection() {
  const pathForConnection = 'test/connection';
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration or networks.");
    }
  }
}

// Helper to remove 'undefined' fields so that Firestore setDoc / updateDoc does not crash
export function cleanUndefined<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(cleanUndefined) as unknown as T;
  }
  const cleanObj: any = {};
  for (const key of Object.keys(obj)) {
    const val = (obj as any)[key];
    if (val !== undefined) {
      cleanObj[key] = cleanUndefined(val);
    }
  }
  return cleanObj as T;
}

// --- MEDIA EXTERNALIZATION SYSTEM (Prevents 1MB Firestore Doc Size Limit Failures) ---
const MEDIA_PREFIX = '__fs_media__:';
const mediaCache = new Map<string, string>();
const mediaIdByDataUrl = new Map<string, string>();
const uploadedMediaIds = new Set<string>();
const pendingMediaReads = new Map<string, Promise<string | null>>();
const unresolvedMediaPaths = new Map<string, string>();

const LEGACY_ASSET_REPLACEMENTS: Array<[RegExp, string]> = [
  [/^(?:\/assets|\/src\/assets\/images)\/hero_gifts_banner_1780500446361(?:-[^./]+)?\.png$/i, '/images/hero_gifts_banner.png'],
  [/^(?:\/assets|\/src\/assets\/images)\/cakes_category_img_1780500466165(?:-[^./]+)?\.png$/i, '/images/cakes_category.png'],
  [/^(?:\/assets|\/src\/assets\/images)\/flowers_category_img_1780500483282(?:-[^./]+)?\.png$/i, '/images/flowers_category.png'],
  [/^(?:\/assets|\/src\/assets\/images)\/personalized_gifts_img_1780500500855(?:-[^./]+)?\.png$/i, '/images/personalized_gifts.png'],
];

function normalizeStaticAssetPath(value: string): string {
  if (!value || typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (trimmed.startsWith('data:') || trimmed.startsWith(MEDIA_PREFIX)) return trimmed;
  for (const [pattern, replacement] of LEGACY_ASSET_REPLACEMENTS) {
    if (pattern.test(trimmed)) {
      return replacement;
    }
  }
  return value;
}

function hashDataUrl(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 = ((h2 << 5) + h2) ^ ch;
  }
  return `img_${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}_${input.length}`;
}

async function storeDataUrlAsMediaAsset(rawDataUrl: string): Promise<string> {
  if (!rawDataUrl || typeof rawDataUrl !== 'string' || !rawDataUrl.startsWith('data:image/')) {
    return rawDataUrl;
  }
  const existingMediaId = mediaIdByDataUrl.get(rawDataUrl);
  if (existingMediaId && uploadedMediaIds.has(existingMediaId)) {
    return `${MEDIA_PREFIX}${existingMediaId}`;
  }
  let normalized = await compressBase64String(rawDataUrl, 960, 0.72, 20000);
  if (normalized.length > 620000) {
    normalized = await compressBase64String(normalized, 680, 0.58, 0);
  }
  if (normalized.length > 680000) {
    normalized = await compressBase64String(normalized, 480, 0.45, 0);
  }
  const mediaId = hashDataUrl(normalized);
  mediaCache.set(mediaId, normalized);
  mediaIdByDataUrl.set(normalized, mediaId);
  mediaIdByDataUrl.set(rawDataUrl, mediaId);
  if (!uploadedMediaIds.has(mediaId)) {
    await setDoc(doc(db, 'media_assets', mediaId), {
      id: mediaId,
      dataUrl: normalized,
      updatedAt: Date.now(),
    });
    uploadedMediaIds.add(mediaId);
  }
  return `${MEDIA_PREFIX}${mediaId}`;
}

async function externalizeMediaInObject<T>(obj: T): Promise<T> {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') {
    if (obj.startsWith('data:image/')) {
      return (await storeDataUrlAsMediaAsset(obj)) as unknown as T;
    }
    return normalizeStaticAssetPath(obj) as unknown as T;
  }
  if (Array.isArray(obj)) {
    const mapped = await Promise.all(obj.map((item) => externalizeMediaInObject(item)));
    return mapped as unknown as T;
  }
  if (typeof obj === 'object') {
    const entries = await Promise.all(
      Object.keys(obj as any).map(async (k) => [k, await externalizeMediaInObject((obj as any)[k])] as const)
    );
    const out: any = {};
    for (const [k, v] of entries) {
      out[k] = v;
    }
    return out as T;
  }
  return obj;
}

function collectMediaIds(obj: any, found: Set<string>) {
  if (obj === null || obj === undefined) return;
  if (typeof obj === 'string') {
    if (obj.startsWith(MEDIA_PREFIX)) {
      const id = obj.slice(MEDIA_PREFIX.length);
      if (id) found.add(id);
    }
    return;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) collectMediaIds(item, found);
    return;
  }
  if (typeof obj === 'object') {
    for (const key of Object.keys(obj)) collectMediaIds(obj[key], found);
  }
}

async function fetchMediaAssetById(mediaId: string): Promise<string | null> {
  if (mediaCache.has(mediaId)) {
    return mediaCache.get(mediaId) || null;
  }
  const existingPromise = pendingMediaReads.get(mediaId);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    try {
      const ref = doc(db, 'media_assets', mediaId);
      let snap = await getDoc(ref).catch(() => null);
      if (!snap || !snap.exists()) {
        snap = await getDocFromServer(ref).catch(() => null);
      }
      if (!snap || !snap.exists()) {
        await new Promise((r) => setTimeout(r, 300));
        snap = await getDocFromServer(ref).catch(() => null);
      }
      if (snap && snap.exists()) {
        const dataUrl = snap.data()?.dataUrl;
        if (typeof dataUrl === 'string' && dataUrl) {
          mediaCache.set(mediaId, dataUrl);
          mediaIdByDataUrl.set(dataUrl, mediaId);
          uploadedMediaIds.add(mediaId);
          return dataUrl;
        }
      }
    } catch (err) {
      console.warn(`Failed resolving media asset ${mediaId}:`, err);
    } finally {
      pendingMediaReads.delete(mediaId);
    }
    return null;
  })();

  pendingMediaReads.set(mediaId, task);
  return task;
}

function clearUnresolvedPrefix(docKey: string) {
  const prefix = `${docKey}::`;
  for (const key of Array.from(unresolvedMediaPaths.keys())) {
    if (key.startsWith(prefix)) {
      unresolvedMediaPaths.delete(key);
    }
  }
}

function replaceMediaRefsInObject<T>(obj: T, docKey?: string, path: string = ''): T {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') {
    if (obj.startsWith(MEDIA_PREFIX)) {
      const id = obj.slice(MEDIA_PREFIX.length);
      const cached = mediaCache.get(id);
      if (cached) {
        return cached as unknown as T;
      }
      if (docKey) {
        unresolvedMediaPaths.set(`${docKey}::${path}`, obj);
      }
      return '' as unknown as T;
    }
    return normalizeStaticAssetPath(obj) as unknown as T;
  }
  if (Array.isArray(obj)) {
    return obj.map((item, idx) => replaceMediaRefsInObject(item, docKey, `${path}[${idx}]`)) as unknown as T;
  }
  if (typeof obj === 'object') {
    const out: any = {};
    for (const key of Object.keys(obj as any)) {
      const nextPath = path ? `${path}.${key}` : key;
      out[key] = replaceMediaRefsInObject((obj as any)[key], docKey, nextPath);
    }
    return out as T;
  }
  return obj;
}

function restoreUnresolvedMediaTokens<T>(obj: T, docKey: string, path: string = ''): T {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') {
    if (obj === '') {
      const preserved = unresolvedMediaPaths.get(`${docKey}::${path}`);
      if (preserved) {
        return preserved as unknown as T;
      }
    }
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map((item, idx) => restoreUnresolvedMediaTokens(item, docKey, `${path}[${idx}]`)) as unknown as T;
  }
  if (typeof obj === 'object') {
    const out: any = {};
    for (const key of Object.keys(obj as any)) {
      const nextPath = path ? `${path}.${key}` : key;
      out[key] = restoreUnresolvedMediaTokens((obj as any)[key], docKey, nextPath);
    }
    return out as T;
  }
  return obj;
}

async function resolveMediaInObject<T>(obj: T, docKey?: string): Promise<T> {
  const ids = new Set<string>();
  collectMediaIds(obj, ids);
  const missing = Array.from(ids).filter((id) => !mediaCache.has(id));
  if (missing.length > 0) {
    await Promise.all(missing.map((id) => fetchMediaAssetById(id)));
  }
  if (docKey) {
    clearUnresolvedPrefix(docKey);
  }
  return replaceMediaRefsInObject(obj, docKey);
}

function assertDocUnderLimit(payload: any, label: string): void {
  const bytes = new Blob([JSON.stringify(payload)]).size;
  if (bytes > 950000) {
    throw new Error(`${label} payload (${bytes} bytes) exceeds Firestore safe document size limit.`);
  }
}

// 1. PRODUCTS DB METHODS
export async function getProductsFromFirestore(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path));
    const snapshot = await getDocs(q);
    const list: Product[] = [];
    
    snapshot.forEach((docSnap) => {
      const p = docSnap.data() as Product;
      if (p.id === 'custom_cake_1782716107529' && (p.price === 0 || p.adminNote?.includes('Free Test'))) {
        p.price = 999;
        p.originalPrice = 1199;
        p.adminNote = 'Same Day Delivery';
        delete p.deliveryFee;
      }
      list.push(p);
    });

    if (list.length === 0) {
      return PRODUCTS;
    }
    return await resolveMediaInObject(list, 'products');
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return PRODUCTS;
  }
}

// In-memory cache of deleted product IDs to prevent unwanted re-seeding of intentionally removed items
let cachedDeletedIds = new Set<string>();
let deletedIdsLoaded = false;

export async function getDeletedProductIds(): Promise<Set<string>> {
  try {
    const snap = await getDocFromServer(doc(db, 'store_config', 'deleted_products')).catch(() => null);
    if (snap && snap.exists() && Array.isArray(snap.data()?.ids)) {
      cachedDeletedIds = new Set(snap.data()?.ids);
    }
    deletedIdsLoaded = true;
  } catch (e) {
    // ignore
  }
  return cachedDeletedIds;
}

export async function markProductAsDeleted(productId: string): Promise<void> {
  cachedDeletedIds.add(productId);
  try {
    await setDoc(doc(db, 'store_config', 'deleted_products'), {
      ids: Array.from(cachedDeletedIds)
    }, { merge: true });
  } catch (e) {
    console.warn("Failed saving deleted product id to Firestore:", e);
  }
}

export async function unmarkProductAsDeleted(productId: string): Promise<void> {
  if (cachedDeletedIds.has(productId)) {
    cachedDeletedIds.delete(productId);
    try {
      await setDoc(doc(db, 'store_config', 'deleted_products'), {
        ids: Array.from(cachedDeletedIds)
      }, { merge: true });
    } catch (e) {
      console.warn("Failed updating deleted products in Firestore:", e);
    }
  }
}

export function subscribeToProductsFromFirestore(onUpdate: (products: Product[]) => void): () => void {
  const path = 'products';
  let latestSnapshot: any = null;
  let productsSeeded = false;
  let productsMetaLoaded = false;
  let emitSeq = 0;

  const emitProducts = () => {
    if (!latestSnapshot || !deletedIdsLoaded || !productsMetaLoaded) return;
    const firestoreMap = new Map<string, Product>();
    latestSnapshot.forEach((docSnap: any) => {
      const p = docSnap.data() as Product;
      if (p.id === 'custom_cake_1782716107529' && (p.price === 0 || p.adminNote?.includes('Free Test'))) {
        p.price = 999;
        p.originalPrice = 1199;
        p.adminNote = 'Same Day Delivery';
        delete p.deliveryFee;
      }
      firestoreMap.set(p.id, p);
    });

    const list: Product[] = [];
    const addedIds = new Set<string>();

    // 1. Authoritative Firestore products (contain user-uploaded images, prices, visibility, customizations)
    firestoreMap.forEach((prod) => {
      list.push(prod);
      addedIds.add(prod.id);
    });

    // 2. Only merge default PRODUCTS before initial server seeding completes
    if (!productsSeeded) {
      PRODUCTS.forEach((defaultProd) => {
        if (!addedIds.has(defaultProd.id) && !cachedDeletedIds.has(defaultProd.id)) {
          list.push(defaultProd);
          addedIds.add(defaultProd.id);
        }
      });
    }

    const seq = ++emitSeq;
    resolveMediaInObject(list, 'products').then((resolved) => {
      if (seq === emitSeq) {
        onUpdate(resolved);
      }
    }).catch((err) => {
      console.warn("Product media resolution warning:", err);
      if (seq === emitSeq) onUpdate(list);
    });
  };

  const unsubMeta = onSnapshot(doc(db, 'store_config', 'products_meta'), (snap) => {
    productsSeeded = !!(snap.exists() && snap.data()?.seeded);
    productsMetaLoaded = true;
    emitProducts();
  }, () => {
    productsMetaLoaded = true;
    emitProducts();
  });

  // Subscribe to deleted_products so deleted defaults never flash or resurrect across sessions
  const unsubDeleted = onSnapshot(doc(db, 'store_config', 'deleted_products'), (docSnap) => {
    if (docSnap.exists() && Array.isArray(docSnap.data()?.ids)) {
      cachedDeletedIds = new Set(docSnap.data()?.ids);
    }
    deletedIdsLoaded = true;
    emitProducts();
  }, async () => {
    await getDeletedProductIds();
    emitProducts();
  });

  getDeletedProductIds().then(() => emitProducts()).catch(() => {});

  const unsubscribe = onSnapshot(collection(db, path), (snapshot) => {
    latestSnapshot = snapshot;
    emitProducts();
  }, (err) => {
    console.error("Error listening to products collection:", err);
  });

  return () => {
    unsubscribe();
    unsubDeleted();
    unsubMeta();
  };
}

export async function ensureDefaultProducts(): Promise<void> {
  const path = 'products';
  try {
    const metaRef = doc(db, 'store_config', 'products_meta');
    const metaSnap = await getDocFromServer(metaRef);
    if (metaSnap.exists() && metaSnap.data()?.seeded) {
      return;
    }

    const [deletedSnap, serverSnapshot] = await Promise.all([
      getDocFromServer(doc(db, 'store_config', 'deleted_products')),
      getDocsFromServer(collection(db, path)),
    ]);

    const deletedIds = new Set<string>(
      deletedSnap.exists() && Array.isArray(deletedSnap.data()?.ids)
        ? deletedSnap.data()!.ids
        : []
    );
    cachedDeletedIds = deletedIds;
    deletedIdsLoaded = true;

    const existingIds = new Set<string>();
    serverSnapshot.forEach((docSnap) => {
      existingIds.add(docSnap.id);
    });

    let seededCount = 0;
    for (const prod of PRODUCTS) {
      if (!existingIds.has(prod.id) && !deletedIds.has(prod.id)) {
        const prepared = await externalizeMediaInObject(cleanUndefined(prod));
        await setDoc(doc(db, path, prod.id), prepared);
        seededCount++;
      }
    }

    await setDoc(metaRef, { seeded: true, seededAt: Date.now() }, { merge: true });
    if (seededCount > 0) {
      console.log(`[Firestore Sync] Seeded ${seededCount} initial products to Firestore.`);
    }
  } catch (err) {
    // Offline or transient error: abort without modifying Firestore!
    console.warn("Skipped ensureDefaultProducts (waiting for server connectivity):", err);
  }
}

// 1B. CATEGORIES DB METHODS
let cachedDeletedCategoryIds = new Set<string>();
let deletedCategoryIdsLoaded = false;

export async function getDeletedCategoryIds(): Promise<Set<string>> {
  try {
    const snap = await getDocFromServer(doc(db, 'store_config', 'deleted_categories')).catch(() => null);
    if (snap && snap.exists() && Array.isArray(snap.data()?.ids)) {
      cachedDeletedCategoryIds = new Set(snap.data()?.ids);
    }
    deletedCategoryIdsLoaded = true;
  } catch (e) {
    // ignore
  }
  return cachedDeletedCategoryIds;
}

export async function markCategoryAsDeleted(categoryId: string): Promise<void> {
  cachedDeletedCategoryIds.add(categoryId);
  try {
    await setDoc(doc(db, 'store_config', 'deleted_categories'), {
      ids: Array.from(cachedDeletedCategoryIds)
    }, { merge: true });
  } catch (e) {
    console.warn("Failed saving deleted category id to Firestore:", e);
  }
}

export async function unmarkCategoryAsDeleted(categoryId: string): Promise<void> {
  if (cachedDeletedCategoryIds.has(categoryId)) {
    cachedDeletedCategoryIds.delete(categoryId);
    try {
      await setDoc(doc(db, 'store_config', 'deleted_categories'), {
        ids: Array.from(cachedDeletedCategoryIds)
      }, { merge: true });
    } catch (e) {
      console.warn("Failed updating deleted categories in Firestore:", e);
    }
  }
}

export async function ensureDefaultCategories(): Promise<void> {
  const path = 'categories';
  try {
    const metaRef = doc(db, 'store_config', 'categories_meta');
    const metaSnap = await getDocFromServer(metaRef);
    if (metaSnap.exists() && metaSnap.data()?.seeded) {
      return;
    }

    const [deletedSnap, serverSnapshot] = await Promise.all([
      getDocFromServer(doc(db, 'store_config', 'deleted_categories')),
      getDocsFromServer(collection(db, path)),
    ]);

    const deletedCatIds = new Set<string>(
      deletedSnap.exists() && Array.isArray(deletedSnap.data()?.ids)
        ? deletedSnap.data()!.ids
        : []
    );
    cachedDeletedCategoryIds = deletedCatIds;
    deletedCategoryIdsLoaded = true;

    const existingIds = new Set<string>();
    serverSnapshot.forEach((d) => existingIds.add(d.id));

    for (const cat of CATEGORIES) {
      if (!existingIds.has(cat.id) && !deletedCatIds.has(cat.id)) {
        const prepared = await externalizeMediaInObject(cleanUndefined(cat));
        await setDoc(doc(db, path, cat.id), prepared);
      }
    }

    await setDoc(metaRef, { seeded: true, seededAt: Date.now() }, { merge: true });
  } catch (err) {
    // Offline or transient error: abort without modifying Firestore!
    console.warn("Skipped ensureDefaultCategories (waiting for server connectivity):", err);
  }
}

export function subscribeToCategoriesFromFirestore(onUpdate: (categories: Category[]) => void): () => void {
  const path = 'categories';
  let latestSnapshot: any = null;
  let categoriesSeeded = false;
  let categoriesMetaLoaded = false;
  let emitSeq = 0;

  const emitCategories = () => {
    if (!latestSnapshot || !deletedCategoryIdsLoaded || !categoriesMetaLoaded) return;
    const list: Category[] = [];
    const keys = new Set<string>();
    latestSnapshot.forEach((docSnap: any) => {
      const docData = docSnap.data() as Category;
      list.push(docData);
      keys.add(docData.id);
    });

    if (!categoriesSeeded) {
      CATEGORIES.forEach((cat) => {
        if (!keys.has(cat.id) && !cachedDeletedCategoryIds.has(cat.id)) {
          list.push(cat);
        }
      });
    }

    const sorted = list.sort((a, b) => {
      const orderA =
        a.displayOrder !== undefined && a.displayOrder !== null && !isNaN(Number(a.displayOrder))
          ? Number(a.displayOrder)
          : 999;
      const orderB =
        b.displayOrder !== undefined && b.displayOrder !== null && !isNaN(Number(b.displayOrder))
          ? Number(b.displayOrder)
          : 999;
      return orderA - orderB;
    });

    const seq = ++emitSeq;
    resolveMediaInObject(sorted, 'categories').then((resolved) => {
      if (seq === emitSeq) {
        onUpdate(resolved);
      }
    }).catch((err) => {
      console.warn("Category media resolution warning:", err);
      if (seq === emitSeq) onUpdate(sorted);
    });
  };

  const unsubMeta = onSnapshot(doc(db, 'store_config', 'categories_meta'), (snap) => {
    categoriesSeeded = !!(snap.exists() && snap.data()?.seeded);
    categoriesMetaLoaded = true;
    emitCategories();
  }, () => {
    categoriesMetaLoaded = true;
    emitCategories();
  });

  const unsubDeleted = onSnapshot(doc(db, 'store_config', 'deleted_categories'), (docSnap) => {
    if (docSnap.exists() && Array.isArray(docSnap.data()?.ids)) {
      cachedDeletedCategoryIds = new Set(docSnap.data()?.ids);
    }
    deletedCategoryIdsLoaded = true;
    emitCategories();
  }, async () => {
    await getDeletedCategoryIds();
    emitCategories();
  });

  getDeletedCategoryIds().then(() => emitCategories()).catch(() => {});

  const unsubscribe = onSnapshot(collection(db, path), (snapshot) => {
    latestSnapshot = snapshot;
    emitCategories();
  }, (err) => {
    console.warn("Firestore categories load error:", err);
  });

  return () => {
    unsubscribe();
    unsubDeleted();
    unsubMeta();
  };
}

export async function saveCategoryToFirestore(category: Category): Promise<void> {
  const path = `categories/${category.id}`;
  try {
    await unmarkCategoryAsDeleted(category.id);
    const sanitized = {
      ...category,
      image: cleanImageUrl(category.image || ''),
    };
    const cleaned = restoreUnresolvedMediaTokens(cleanUndefined(sanitized), 'categories');
    const prepared = await externalizeMediaInObject(cleaned);
    assertDocUnderLimit(prepared, `Category ${category.id}`);
    await setDoc(doc(db, 'categories', category.id), prepared);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategoryFromFirestore(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
    await markCategoryAsDeleted(categoryId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToCouponsFromFirestore(onUpdate: (coupons: Coupon[]) => void): () => void {
  const path = 'coupons';
  const unsubscribe = onSnapshot(collection(db, path), (snapshot) => {
    const list: Coupon[] = [];
    snapshot.forEach((docSnap) => {
      list.push(docSnap.data() as Coupon);
    });
    onUpdate(list);
  }, (err) => {
    console.error("Error listening to coupons collection:", err);
  });
  return unsubscribe;
}

export async function ensureDefaultCoupons(): Promise<void> {
  const path = 'coupons';
  try {
    const metaRef = doc(db, 'store_config', 'coupons_meta');
    const metaSnap = await getDocFromServer(metaRef);
    if (metaSnap.exists() && metaSnap.data()?.seeded) {
      return;
    }

    const snapshot = await getDocsFromServer(collection(db, path));
    const existingCodes = new Set<string>();
    snapshot.forEach((docSnap) => {
      existingCodes.add(docSnap.id);
    });

    const defaultCoupons: Coupon[] = [
      { code: 'ROCX100', discountType: 'flat', discountValue: 100, minOrderAmount: 599, description: 'FLAT ₹100 Off on orders above ₹599!', isActive: true, showInCart: true },
      { code: 'CAKE20', discountType: 'percentage', discountValue: 20, minOrderAmount: 999, description: '20% OFF on all gourmet cakes! Max ₹250', isActive: true, showInCart: true },
      { code: 'WELCOME50', discountType: 'flat', discountValue: 50, minOrderAmount: 399, description: 'FLAT ₹50 OFF on your inaugural order!', isActive: true, showInCart: true },
    ];

    for (const c of defaultCoupons) {
      if (!existingCodes.has(c.code)) {
        await setDoc(doc(db, path, c.code), cleanUndefined(c));
      }
    }

    await setDoc(metaRef, { seeded: true }, { merge: true });
  } catch (err) {
    console.warn("Skipped ensureDefaultCoupons (waiting for server connectivity):", err);
  }
}

export async function addProductToFirestore(product: Product): Promise<void> {
  const path = `products/${product.id}`;
  try {
    await unmarkProductAsDeleted(product.id);
    const sanitized: Product = {
      ...product,
      image: cleanImageUrl(product.image || ''),
      images: product.images ? product.images.map((u) => cleanImageUrl(u)).filter(Boolean) : undefined,
    };
    const cleaned = restoreUnresolvedMediaTokens(cleanUndefined(sanitized), 'products');
    const prepared = await externalizeMediaInObject(cleaned);
    assertDocUnderLimit(prepared, `Product ${product.id}`);
    await setDoc(doc(db, 'products', product.id), prepared);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
    await markProductAsDeleted(productId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateProductPriceInFirestore(productId: string, newPrice: number): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), { price: newPrice });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProductInFirestore(product: Product): Promise<void> {
  const path = `products/${product.id}`;
  try {
    await unmarkProductAsDeleted(product.id);
    const sanitized: Product = {
      ...product,
      image: cleanImageUrl(product.image || ''),
      images: product.images ? product.images.map((u) => cleanImageUrl(u)).filter(Boolean) : undefined,
    };
    const cleaned = restoreUnresolvedMediaTokens(cleanUndefined(sanitized), 'products');
    const prepared = await externalizeMediaInObject(cleaned);
    assertDocUnderLimit(prepared, `Product ${product.id}`);
    await setDoc(doc(db, 'products', product.id), prepared);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function restoreDefaultProducts(): Promise<void> {
  const path = 'products';
  try {
    cachedDeletedIds.clear();
    await setDoc(doc(db, 'store_config', 'deleted_products'), { ids: [] });
    for (const prod of PRODUCTS) {
      await setDoc(doc(db, path, prod.id), cleanUndefined(prod));
    }
    console.log("Default products restored successfully");
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// 2. ORDERS DB METHODS
export async function getOrdersFromFirestore(): Promise<any[]> {
  const path = 'orders';
  try {
    const snapshot = await getDocs(collection(db, path));
    const list: any[] = [];
    snapshot.forEach((docSnap) => {
      list.push(docSnap.data());
    });
    // Sort by order creation date or standard numeric order ID
    list.sort((a, b) => b.id.localeCompare(a.id));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return [];
  }
}

export async function getOrderFromFirestore(orderId: string): Promise<any | null> {
  const path = `orders/${orderId}`;
  try {
    const docSnap = await getDocFromServer(doc(db, 'orders', orderId));
    if (docSnap.exists()) {
      return docSnap.data();
    }
    return null;
  } catch (error) {
    console.error(`Error fetching order ${orderId}:`, error);
    return null;
  }
}

export function subscribeToOrdersFromFirestore(onUpdate: (orders: any[]) => void, onError?: (error: any) => void): () => void {
  const path = 'orders';
  const unsubscribe = onSnapshot(collection(db, path), (snapshot) => {
    const list: any[] = [];
    snapshot.forEach((docSnap) => {
      list.push(docSnap.data());
    });
    list.sort((a, b) => b.id.localeCompare(a.id));
    onUpdate(list);
  }, (error) => {
    console.error("Firestore Orders Subscription Error:", error);
    if (onError) {
      onError(error);
    }
  });
  return unsubscribe;
}

export async function addOrderToFirestore(order: any): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    await setDoc(doc(db, 'orders', order.id), cleanUndefined(order));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateOrderStatusInFirestore(orderId: string, status: string, estimatedDelivery?: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const updateData: any = { status };
    if (estimatedDelivery !== undefined) {
      updateData.estimatedDelivery = estimatedDelivery;
    }
    await updateDoc(doc(db, 'orders', orderId), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderOtpInFirestore(orderId: string, deliveryOtp: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), { deliveryOtp });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderPaymentStatusInFirestore(orderId: string, paymentStatus: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), { paymentStatus });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderPickupInFirestore(orderId: string, deliveryAgentPicked: boolean): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), { deliveryAgentPicked });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function assignOrderRiderInFirestore(orderId: string, assignedRiderId: string, assignedRiderName: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), { assignedRiderId, assignedRiderName });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderFromFirestore(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllOrdersFromFirestore(): Promise<void> {
  const path = 'orders';
  try {
    const snapshot = await getDocs(collection(db, path));
    const deletePromises = snapshot.docs.map((d) => deleteDoc(d.ref));
    await Promise.all(deletePromises);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// 3. COUPONS DB METHODS
export async function getCouponsFromFirestore(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const snapshot = await getDocs(collection(db, path));
    const list: Coupon[] = [];
    snapshot.forEach((docSnap) => {
      list.push(docSnap.data() as Coupon);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return [];
  }
}

export async function addCouponToFirestore(coupon: Coupon): Promise<void> {
  const path = `coupons/${coupon.code}`;
  try {
    await setDoc(doc(db, 'coupons', coupon.code), coupon);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCouponFromFirestore(code: string): Promise<void> {
  const path = `coupons/${code}`;
  try {
    await deleteDoc(doc(db, 'coupons', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// 4. SLIDES DB METHODS
export const DEFAULT_SLIDES: Slide[] = [
  {
    id: 'slide_1',
    image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1200&q=80',
    title: 'Perfect Gifts for Every Birthday',
    badge: 'Signature Collection',
    subtitle: 'Bespoke strawberry chocolate layers baked fresh on delivery day.'
  },
  {
    id: 'slide_2',
    image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=1200&q=80',
    title: 'Celebrate Life with Exquisite Petals',
    badge: 'Fresh Daily',
    subtitle: 'Handcrafted premium floral arrangements delivered straight from the hub.'
  },
  {
    id: 'slide_3',
    image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1200&q=80',
    title: 'Gilded Combos & Premium Bundles',
    badge: 'Curated Joys',
    subtitle: 'Sophisticated dynamic gifting packages designed to impress.'
  }
];

export function subscribeToSlidesFromFirestore(onUpdate: (slides: Slide[]) => void): () => void {
  const path = 'slides';
  let latestSnapshot: any = null;
  let slidesSeeded = false;
  let metaLoaded = false;
  let emitSeq = 0;

  const emitSlides = () => {
    if (!latestSnapshot) return;
    const list: Slide[] = [];
    latestSnapshot.forEach((docSnap: any) => {
      list.push(docSnap.data() as Slide);
    });

    if (list.length > 0 || (metaLoaded && slidesSeeded)) {
      list.sort((a, b) => a.id.localeCompare(b.id));
      const seq = ++emitSeq;
      resolveMediaInObject(list, 'slides').then((resolved) => {
        if (seq === emitSeq) onUpdate(resolved);
      }).catch(() => {
        if (seq === emitSeq) onUpdate(list);
      });
    }
  };

  const unsubMeta = onSnapshot(doc(db, 'store_config', 'slides_meta'), (snap) => {
    slidesSeeded = !!(snap.exists() && snap.data()?.seeded);
    metaLoaded = true;
    emitSlides();
  }, () => {
    metaLoaded = true;
    emitSlides();
  });

  const unsubscribe = onSnapshot(collection(db, path), (snapshot) => {
    latestSnapshot = snapshot;
    emitSlides();
  }, (err) => {
    console.error("Error subscribing to slides collection:", err);
  });

  return () => {
    unsubscribe();
    unsubMeta();
  };
}

export async function ensureDefaultSlides(): Promise<void> {
  const path = 'slides';
  try {
    const metaRef = doc(db, 'store_config', 'slides_meta');
    const metaSnap = await getDocFromServer(metaRef);
    if (metaSnap.exists() && metaSnap.data()?.seeded) {
      return;
    }

    const snapshot = await getDocsFromServer(collection(db, path));
    if (snapshot.empty) {
      for (const slide of DEFAULT_SLIDES) {
        await setDoc(doc(db, path, slide.id), cleanUndefined(slide));
      }
    }

    await setDoc(metaRef, { seeded: true }, { merge: true });
  } catch (err) {
    console.warn("Skipped ensureDefaultSlides (waiting for server connectivity):", err);
  }
}

export async function addSlideToFirestore(slide: Slide): Promise<void> {
  const path = `slides/${slide.id}`;
  try {
    const sanitized: Slide = {
      ...slide,
      image: cleanImageUrl(slide.image || ''),
    };
    const cleaned = restoreUnresolvedMediaTokens(cleanUndefined(sanitized), 'slides');
    const prepared = await externalizeMediaInObject(cleaned);
    assertDocUnderLimit(prepared, `Slide ${slide.id}`);
    await setDoc(doc(db, 'slides', slide.id), prepared);
    await setDoc(doc(db, 'store_config', 'slides_meta'), { seeded: true }, { merge: true }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSlideFromFirestore(slideId: string): Promise<void> {
  const path = `slides/${slideId}`;
  try {
    await deleteDoc(doc(db, 'slides', slideId));
    await setDoc(doc(db, 'store_config', 'slides_meta'), { seeded: true }, { merge: true }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// 5. GALLERY DB METHODS
export const DEFAULT_GALLERY: GalleryItem[] = [
  {
    id: 'gal_1',
    image: 'https://images.unsplash.com/photo-1535141192574-5d4897c13636?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'gal_2',
    image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'gal_3',
    image: 'https://images.unsplash.com/photo-1533782654613-826a072dd6f3?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'gal_4',
    image: 'https://images.unsplash.com/photo-1519869325930-281384150729?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'gal_5',
    image: 'https://images.unsplash.com/photo-1562266649-147a622a61d5?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'gal_6',
    image: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'gal_7',
    image: 'https://images.unsplash.com/photo-1518047601542-79f18c655718?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'gal_8',
    image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=600&q=80'
  }
];

export function subscribeToGalleryFromFirestore(onUpdate: (gallery: GalleryItem[]) => void): () => void {
  const path = 'gallery';
  let latestSnapshot: any = null;
  let gallerySeeded = false;
  let metaLoaded = false;
  let emitSeq = 0;

  const emitGallery = () => {
    if (!latestSnapshot) return;
    const list: GalleryItem[] = [];
    latestSnapshot.forEach((docSnap: any) => {
      list.push(docSnap.data() as GalleryItem);
    });

    if (list.length > 0 || (metaLoaded && gallerySeeded)) {
      list.sort((a, b) => a.id.localeCompare(b.id));
      const seq = ++emitSeq;
      resolveMediaInObject(list, 'gallery').then((resolved) => {
        if (seq === emitSeq) onUpdate(resolved);
      }).catch(() => {
        if (seq === emitSeq) onUpdate(list);
      });
    }
  };

  const unsubMeta = onSnapshot(doc(db, 'store_config', 'gallery_meta'), (snap) => {
    gallerySeeded = !!(snap.exists() && snap.data()?.seeded);
    metaLoaded = true;
    emitGallery();
  }, () => {
    metaLoaded = true;
    emitGallery();
  });

  const unsubscribe = onSnapshot(collection(db, path), (snapshot) => {
    latestSnapshot = snapshot;
    emitGallery();
  }, (err) => {
    console.error("Error subscribing to gallery collection:", err);
  });

  return () => {
    unsubscribe();
    unsubMeta();
  };
}

export async function ensureDefaultGallery(): Promise<void> {
  const path = 'gallery';
  try {
    const metaRef = doc(db, 'store_config', 'gallery_meta');
    const metaSnap = await getDocFromServer(metaRef);
    if (metaSnap.exists() && metaSnap.data()?.seeded) {
      return;
    }

    const snapshot = await getDocsFromServer(collection(db, path));
    if (snapshot.empty) {
      for (const item of DEFAULT_GALLERY) {
        await setDoc(doc(db, path, item.id), cleanUndefined(item));
      }
    }

    await setDoc(metaRef, { seeded: true }, { merge: true });
  } catch (err) {
    console.warn("Skipped ensureDefaultGallery (waiting for server connectivity):", err);
  }
}

export async function addGalleryItemToFirestore(item: GalleryItem): Promise<void> {
  const path = `gallery/${item.id}`;
  try {
    const sanitized: GalleryItem = {
      ...item,
      image: cleanImageUrl(item.image || ''),
    };
    const cleaned = restoreUnresolvedMediaTokens(cleanUndefined(sanitized), 'gallery');
    const prepared = await externalizeMediaInObject(cleaned);
    assertDocUnderLimit(prepared, `Gallery ${item.id}`);
    await setDoc(doc(db, 'gallery', item.id), prepared);
    await setDoc(doc(db, 'store_config', 'gallery_meta'), { seeded: true }, { merge: true }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGalleryItemFromFirestore(itemId: string): Promise<void> {
  const path = `gallery/${itemId}`;
  try {
    await deleteDoc(doc(db, 'gallery', itemId));
    await setDoc(doc(db, 'store_config', 'gallery_meta'), { seeded: true }, { merge: true }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// 6. STORE SETTINGS CONFIGURATION DB METHODS
export const DEFAULT_STORE_CONFIG: StoreConfig = {
  deliveryZones: [
    { id: 'zone_1', name: 'Zone 1 (Local)', pincodes: '721301, 721302, 721306, 721305', basePrice: 100, allowExpress: true },
    { id: 'zone_2', name: 'Zone 2 (Mid)', pincodes: '721101, 721102, 721303, 721145', basePrice: 200, allowExpress: true },
    { id: 'zone_default', name: 'Rest of Areas', pincodes: '*', basePrice: 250, allowExpress: false }
  ],
  deliveryTimeSlots: [
    { id: 'ts_standard', label: 'Any Time On Specified Date', surcharge: 0, type: 'standard' },
    { id: 'ts_express', label: '2 Hours Express Delivery', surcharge: 50, type: 'express' },
    { id: 'ts_midnight', label: 'Midnight Delivery (11:30 PM - 12:00 AM)', surcharge: 100, type: 'midnight' },
    { id: 'ts_f_10_11', label: '10am-11am', surcharge: 100, type: 'fixed' },
    { id: 'ts_f_11_12', label: '11am-12pm', surcharge: 100, type: 'fixed' },
    { id: 'ts_f_12_1', label: '12pm-1pm', surcharge: 100, type: 'fixed' },
    { id: 'ts_f_1_2', label: '1pm-2pm', surcharge: 100, type: 'fixed' },
    { id: 'ts_f_2_3', label: '2pm-3pm', surcharge: 100, type: 'fixed' },
    { id: 'ts_f_3_4', label: '3pm-4pm', surcharge: 100, type: 'fixed' },
    { id: 'ts_f_4_5', label: '4pm-5pm', surcharge: 100, type: 'fixed' },
    { id: 'ts_f_5_6', label: '5pm-6pm', surcharge: 100, type: 'fixed' },
    { id: 'ts_f_6_7', label: '6pm-7pm', surcharge: 100, type: 'fixed' },
    { id: 'ts_f_7_8', label: '7pm-8pm', surcharge: 100, type: 'fixed' },
    { id: 'ts_f_8_9', label: '8pm-9pm', surcharge: 100, type: 'fixed' },
    { id: 'ts_f_10_11pm', label: '10pm-11pm', surcharge: 100, type: 'fixed' }
  ],
  aboutPoints: [
    'Freshly baked and hand-delivered with care.',
    'Personalized gifts, flowers, plants, cakes, and combo boxes in one place.',
    'Easy admin control for categories, sections, and homepage banners.'
  ],
  aboutBgImage: 'https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=1200&q=80',
  flowerSubcategories: [
    {
      id: 'flowers_with_cakes',
      name: 'Flower & Cake',
      image: 'https://images.unsplash.com/photo-1558350130-1b203405786a?auto=format&fit=crop&w=400&q=80',
      tag: 'Classic Combo'
    },
    {
      id: 'flowers_with_chocolates',
      name: 'Flower & Chocolate',
      image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=400&q=80',
      tag: 'Sweet Affection'
    },
    {
      id: 'bouquets',
      name: 'Bouquets',
      image: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=400&q=80',
      tag: 'Fresh Blooms'
    }
  ],
  anniversarySubcategories: [
    {
      id: 'anniversary_cakes',
      name: 'Anniversary Cakes',
      image: 'https://images.unsplash.com/photo-1535254973040-607b474cb50d?auto=format&fit=crop&w=400&q=80',
      tag: 'Sweet Moments'
    },
    {
      id: 'anniversary_flowers',
      name: 'Anniversary Flowers',
      image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=400&q=80',
      tag: 'Romantic Roses'
    },
    {
      id: 'anniversary_combos',
      name: 'Anniversary Combos',
      image: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=400&q=80',
      tag: 'Perfect Pairs'
    }
  ],
  chocolateSubcategories: [
    {
      id: 'premium_chocolates',
      name: 'Premium Chocolates',
      image: 'https://images.unsplash.com/photo-1548907040-4baa42d10919?auto=format&fit=crop&w=400&q=80',
      tag: 'Luxury Bites'
    },
    {
      id: 'chocolate_bouquets',
      name: 'Chocolate Bouquets',
      image: 'https://images.unsplash.com/photo-1614088685112-0a760b71a3c8?auto=format&fit=crop&w=400&q=80',
      tag: 'Sweet Bouquets'
    }
  ],
  plantSubcategories: [
    {
      id: 'indoor_plants',
      name: 'Indoor Plants',
      image: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=400&q=80',
      tag: 'Green Decor'
    },
    {
      id: 'flowering_plants',
      name: 'Flowering Plants',
      image: 'https://images.unsplash.com/photo-1463320898484-cdefebf251eb?auto=format&fit=crop&w=400&q=80',
      tag: 'Blooming Beauty'
    }
  ],
  personalizedSubcategories: [
    {
      id: 'photo_frames',
      name: 'Photo Frames',
      image: 'https://images.unsplash.com/photo-1550989460-0adf9ea622e2?auto=format&fit=crop&w=400&q=80',
      tag: 'Cherished Memories'
    },
    {
      id: 'custom_mugs',
      name: 'Custom Mugs',
      image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=400&q=80',
      tag: 'Everyday Joy'
    }
  ],
  tastePickCategories: [
    { id: "taste_redvelvet", name: "Red Velvet", image: "https://images.unsplash.com/photo-1586788224331-947f68671caf?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_whiteforest", name: "White Forest", image: "https://images.unsplash.com/photo-1535141192574-5d4897c13636?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_strawberry", name: "Strawberry", image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_blueberry", name: "Blueberry", image: "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_rasmalai", name: "Rasmalai", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_fruit", name: "Fresh Fruit", image: "https://images.unsplash.com/photo-1599818815187-578500249870?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_mango", name: "Mango Delight", image: "https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_butterscotch", name: "Butterscotch Crunch", image: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=400&q=80", productIds: [] },
    { id: "taste_kitkat", name: "Kitkat & Gems", image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=400&q=80", productIds: [] },
  ],
  quickCakeCategories: [
    { id: "cakes", name: "All Cakes", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80", tag: "cakes" },
    { id: "birthday", name: "Birthday Cakes", image: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=400&q=80", tag: "birthday" },
    { id: "anniversary", name: "Anniversary Cakes", image: "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=400&q=80", tag: "anniversary" },
    { id: "photo_cake", name: "Photo Cakes", image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=400&q=80", tag: "photo_cake" },
    { id: "heart_shape", name: "Heart Shape Cakes", image: "https://images.unsplash.com/photo-1586788224331-947f68671caf?auto=format&fit=crop&w=400&q=80", tag: "heart_shape" },
    { id: "kids_cake", name: "Kids Cakes", image: "https://images.unsplash.com/photo-1535141192574-5d4897c13636?auto=format&fit=crop&w=400&q=80", tag: "kids_cake" },
  ],
  iconicFlavors: [
    { id: "taste_chocolate", name: "Chocolate Cakes", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_butterscotch", name: "Butterscotch Cakes", image: "https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_blackforest", name: "Black Forest Cakes", image: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_vanilla", name: "Vanilla Cakes", image: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_truffle", name: "Truffle Cakes", image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_pineapple", name: "Pineapple Cakes", image: "https://images.unsplash.com/photo-1562440499-64c9a111f713?auto=format&fit=crop&w=400&q=80" },
  ],
  tastePickSubcategories: [
    { id: "taste_redvelvet", name: "Red Velvet", tag: "Lush & Soft", image: "https://images.unsplash.com/photo-1586788224331-947f68671caf?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_whiteforest", name: "White Forest", tag: "Vanilla & Cream", image: "https://images.unsplash.com/photo-1535141192574-5d4897c13636?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_strawberry", name: "Strawberry", tag: "Berry Love", image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_blueberry", name: "Blueberry", tag: "Fresh Berry", image: "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_rasmalai", name: "Rasmalai", tag: "Indian Fusion", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_fruit", name: "Fresh Fruit", tag: "Healthy Delight", image: "https://images.unsplash.com/photo-1599818815187-578500249870?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_mango", name: "Mango Delight", tag: "King of Fruits", image: "https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_butterscotch", name: "Butterscotch Crunch", tag: "Crunchy & Sweet", image: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=400&q=80" },
    { id: "taste_kitkat", name: "Kitkat & Gems", tag: "Chocolate Crunch", image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=400&q=80" },
  ],
  cakeSubcategories: [
    {
      id: 'photo_cake',
      name: 'Photo Cake',
      image: 'https://images.unsplash.com/photo-1621303837174-89787a7d4729?auto=format&fit=crop&w=400&q=80',
      tag: 'Custom Edible Print'
    },
    {
      id: 'bento_cake',
      name: 'Bento Cake',
      image: 'https://images.unsplash.com/photo-1519869325930-281384150729?auto=format&fit=crop&w=400&q=80',
      tag: 'Mini Aesthetic'
    },
    {
      id: 'pinata_cake',
      name: 'Pinata Cake',
      image: 'https://images.unsplash.com/photo-1542826438-bd32f43d626f?auto=format&fit=crop&w=400&q=80',
      tag: 'Hammer Surprise'
    },
    {
      id: 'kids_cake',
      name: 'Kids Cake',
      image: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=400&q=80',
      tag: 'Fun Theme Designs'
    }
  ],
  giftSubcategories: [
    {
      id: 'flower_combos',
      name: 'Flower Combos',
      image: 'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=400&q=80',
      tag: 'Blooms & Chocolates'
    },
    {
      id: 'cake_combos',
      name: 'Cake Combos',
      image: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=400&q=80',
      tag: 'Dessert & Toy Kits'
    },
    {
      id: 'chocolate_flower',
      name: 'Chocolate & Flower',
      image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=400&q=80',
      tag: 'Sweetest Greetings'
    },
    {
      id: 'personalised_combos',
      name: 'Personalised Combos',
      image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=400&q=80',
      tag: 'Memories & Decor'
    }
  ],
  categoryReviews: {
    default: [
      { id: '1', name: 'Amit Sharma', rating: 5, text: 'Absolutely wonderful experience. The cake was fresh and delivered right on time!' },
      { id: '2', name: 'Priya Das', rating: 5, text: 'Amazing taste and presentation. Highly recommended for any celebration.' },
      { id: '3', name: 'Rahul Verma', rating: 4, text: 'Very good quality, the packaging was also very premium. Loved it.' },
      { id: '4', name: 'Sneha Gupta', rating: 5, text: 'Best customized gift I have ordered online. Great value and service.' }
    ]
  },
  decorationSubcategories: [
    {
      id: 'birthday_decoration',
      name: 'Birthday Decoration',
      image: '/images/decor_birthday.jpg',
      tag: 'Party Setup'
    },
    {
      id: 'anniversary_romantic_decoration',
      name: 'Anniversary Romantic Decoration',
      image: '/images/decor_anniversary.jpg',
      tag: 'Romantic Glow'
    },
    {
      id: 'baby_welcome',
      name: 'Baby Welcome',
      image: '/images/decor_baby_welcome.jpg',
      tag: 'Welcome Baby'
    },
    {
      id: 'festive_theme_decoration',
      name: 'Festive and Theme Decoration',
      image: '/images/decor_festive_theme.jpg',
      tag: 'Seasonal Decor'
    }
  ],
  showPremiumBestSellers: true,
  showCustomCakeCategories: true,
  showDecorationSection: true,
  showPersonalisedBestSellers: true,
  showCakesSection: true,
  showCakeGallery: true,
  showFlowersSection: true,
  showGiftsSection: true,
  showPlantsSection: true,
  showAboutSection: true,
  valentineDayLayout: 'slider',
  manualClosed: false,
  customStoreClosedMessage: ''
};

const STORE_SUBCATEGORY_KEYS: (keyof StoreConfig)[] = [
  'cakeSubcategories',
  'quickCakeCategories',
  'iconicFlavors',
  'photoCakesBannerItems',
  'tastePickCategories',
  'tastePickSubcategories',
  'flowerSubcategories',
  'plantSubcategories',
  'chocolateSubcategories',
  'anniversarySubcategories',
  'personalizedSubcategories',
  'giftSubcategories',
  'dewaliSubcategories',
  'rakhiSubcategories',
  'photoToArtSubcategories',
  'handCraftSubcategories',
  'newYearSubcategories',
  'decorationSubcategories',
];

const STORE_CURATION_KEYS: (keyof StoreConfig)[] = [
  'flowerCuration',
  'birthdayCuration',
  'plantCuration',
];

let storeConfigWriteQueue: Promise<void> = Promise.resolve();

export function subscribeToStoreConfigFromFirestore(
  onUpdate: (config: StoreConfig, isLoaded?: boolean) => void
): () => void {
  const docRef = doc(db, 'store_config', 'settings');
  const subcatsRef = doc(db, 'store_config', 'subcategories');
  const curationsRef = doc(db, 'store_config', 'curations');

  let currentSettings: any = null;
  let currentSubcats: any = null;
  let currentCurations: any = null;
  let settingsSettled = false;
  let subcatsSettled = false;
  let curationsSettled = false;
  let settingsError = false;
  let subcatsError = false;
  let curationsError = false;
  let isDisposed = false;
  let emitSeq = 0;

  const buildMergedConfig = (): StoreConfig => {
    const rawData = {
      ...(currentSettings || {}),
      ...(currentSubcats || {}),
      ...(currentCurations || {}),
    };
    return {
      ...DEFAULT_STORE_CONFIG,
      ...rawData,
      flowerSubcategories: rawData.flowerSubcategories ?? DEFAULT_STORE_CONFIG.flowerSubcategories,
      anniversarySubcategories: rawData.anniversarySubcategories ?? DEFAULT_STORE_CONFIG.anniversarySubcategories,
      chocolateSubcategories: rawData.chocolateSubcategories ?? DEFAULT_STORE_CONFIG.chocolateSubcategories,
      plantSubcategories: rawData.plantSubcategories ?? DEFAULT_STORE_CONFIG.plantSubcategories,
      personalizedSubcategories: rawData.personalizedSubcategories ?? DEFAULT_STORE_CONFIG.personalizedSubcategories,
      quickCakeCategories: rawData.quickCakeCategories ?? DEFAULT_STORE_CONFIG.quickCakeCategories,
      iconicFlavors: rawData.iconicFlavors ?? DEFAULT_STORE_CONFIG.iconicFlavors,
      tastePickCategories: rawData.tastePickCategories ?? DEFAULT_STORE_CONFIG.tastePickCategories,
      tastePickSubcategories: rawData.tastePickSubcategories ?? DEFAULT_STORE_CONFIG.tastePickSubcategories,
      cakeSubcategories: rawData.cakeSubcategories ?? DEFAULT_STORE_CONFIG.cakeSubcategories,
      giftSubcategories: rawData.giftSubcategories ?? DEFAULT_STORE_CONFIG.giftSubcategories,
      decorationSubcategories: rawData.decorationSubcategories ?? DEFAULT_STORE_CONFIG.decorationSubcategories,
    };
  };

  const emitIfReady = () => {
    if (isDisposed || !settingsSettled || !subcatsSettled || !curationsSettled) return;
    const allCleanlyLoaded = !settingsError && !subcatsError && !curationsError;
    const mergedConfig = buildMergedConfig();
    const seq = ++emitSeq;
    resolveMediaInObject(mergedConfig, 'store_config').then((resolved) => {
      if (!isDisposed && seq === emitSeq) {
        onUpdate(resolved, allCleanlyLoaded);
      }
    }).catch((err) => {
      console.warn("StoreConfig media resolution warning:", err);
      if (!isDisposed && seq === emitSeq) {
        onUpdate(mergedConfig, allCleanlyLoaded);
      }
    });
  };

  // Seed initial store_config/settings ONLY if confirmed absent on Firestore server
  (async () => {
    try {
      const serverSnap = await getDocFromServer(docRef);
      if (!serverSnap.exists()) {
        const initialSettings: any = { ...DEFAULT_STORE_CONFIG };
        STORE_SUBCATEGORY_KEYS.forEach((k) => delete initialSettings[k]);
        STORE_CURATION_KEYS.forEach((k) => delete initialSettings[k]);
        await setDoc(docRef, cleanUndefined(initialSettings), { merge: true });
      }
    } catch {
      // Offline or transient network issue: never overwrite Firestore with defaults
    }
  })();

  const unsub1 = onSnapshot(docRef, (docSnap) => {
    if (docSnap.exists()) {
      currentSettings = docSnap.data();
    }
    settingsError = false;
    settingsSettled = true;
    emitIfReady();
  }, async (err) => {
    console.warn("Notice: settings doc subscription:", err);
    try {
      const fallbackSnap = await getDocFromServer(docRef);
      if (fallbackSnap.exists()) currentSettings = fallbackSnap.data();
      settingsError = false;
    } catch {
      settingsError = true;
    }
    settingsSettled = true;
    emitIfReady();
  });

  const unsub2 = onSnapshot(subcatsRef, (docSnap) => {
    if (docSnap.exists()) {
      currentSubcats = docSnap.data();
    }
    subcatsError = false;
    subcatsSettled = true;
    emitIfReady();
  }, async (err) => {
    console.warn("Notice: subcategories doc subscription:", err);
    try {
      const fallbackSnap = await getDocFromServer(subcatsRef);
      if (fallbackSnap.exists()) currentSubcats = fallbackSnap.data();
      subcatsError = false;
    } catch {
      subcatsError = true;
    }
    subcatsSettled = true;
    emitIfReady();
  });

  const unsub3 = onSnapshot(curationsRef, (docSnap) => {
    if (docSnap.exists()) {
      currentCurations = docSnap.data();
    }
    curationsError = false;
    curationsSettled = true;
    emitIfReady();
  }, async (err) => {
    console.warn("Notice: curations doc subscription:", err);
    try {
      const fallbackSnap = await getDocFromServer(curationsRef);
      if (fallbackSnap.exists()) currentCurations = fallbackSnap.data();
      curationsError = false;
    } catch {
      curationsError = true;
    }
    curationsSettled = true;
    emitIfReady();
  });

  return () => {
    isDisposed = true;
    unsub1();
    unsub2();
    unsub3();
  };
}

export async function updateStoreConfigInFirestore(config: StoreConfig): Promise<void> {
  const runWrite = async () => {
    const path = 'store_config/settings';
    const docRef = doc(db, 'store_config', 'settings');
    const subcatsDocRef = doc(db, 'store_config', 'subcategories');
    const curationsDocRef = doc(db, 'store_config', 'curations');

    try {
      const cleanedConfig = restoreUnresolvedMediaTokens(
        cleanUndefined(config) as any,
        'store_config'
      );

      const settingsPayload: any = { ...cleanedConfig, updatedAt: Date.now() };
      const subcatsPayload: any = { updatedAt: Date.now() };
      const curationsPayload: any = { updatedAt: Date.now() };

      STORE_SUBCATEGORY_KEYS.forEach((key) => {
        if (cleanedConfig[key] !== undefined) {
          subcatsPayload[key] = cleanedConfig[key];
        }
        delete settingsPayload[key];
      });

      STORE_CURATION_KEYS.forEach((key) => {
        if (cleanedConfig[key] !== undefined) {
          curationsPayload[key] = cleanedConfig[key];
        }
        delete settingsPayload[key];
      });

      const [finalSettings, finalSubcats, finalCurations] = await Promise.all([
        externalizeMediaInObject(settingsPayload),
        externalizeMediaInObject(subcatsPayload),
        externalizeMediaInObject(curationsPayload),
      ]);

      assertDocUnderLimit(finalSettings, 'store_config/settings');
      assertDocUnderLimit(finalSubcats, 'store_config/subcategories');
      assertDocUnderLimit(finalCurations, 'store_config/curations');

      await Promise.all([
        setDoc(docRef, finalSettings, { merge: true }),
        setDoc(subcatsDocRef, finalSubcats, { merge: true }),
        setDoc(curationsDocRef, finalCurations, { merge: true }),
      ]);
      console.log("[Store Config] Saved store config, subcategories & curations permanently to Firestore!");
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const queued = storeConfigWriteQueue.then(runWrite, runWrite);
  storeConfigWriteQueue = queued.catch(() => {});
  return queued;
}

// 4. DELIVERY RIDERS AUTHENTICATED DB METHODS
export function subscribeToRidersFromFirestore(onUpdate: (riders: any[]) => void): () => void {
  const path = 'delivery_riders';
  const unsubscribe = onSnapshot(collection(db, path), (snapshot) => {
    const list: any[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      list.push({ id: docSnap.id, ...data });
    });
    onUpdate(list);
  }, (error) => {
    console.error("Firestore Riders Subscription Error:", error);
  });
  return unsubscribe;
}

export async function saveRiderToFirestore(rider: any): Promise<void> {
  const path = `delivery_riders/${rider.id}`;
  try {
    await setDoc(doc(db, 'delivery_riders', rider.id), cleanUndefined(rider));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRiderFromFirestore(id: string): Promise<void> {
  const path = `delivery_riders/${id}`;
  try {
    await deleteDoc(doc(db, 'delivery_riders', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// 5. SELLER APPLICATIONS AUTHENTICATED DB METHODS
export function subscribeToSellersFromFirestore(onUpdate: (sellers: any[]) => void): () => void {
  const path = 'seller_applications';
  const unsubscribe = onSnapshot(collection(db, path), (snapshot) => {
    const list: any[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      list.push({ id: docSnap.id, ...data });
    });
    // Sort newly created first visually
    list.sort((a, b) => {
      const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
      return tB - tA;
    });
    onUpdate(list);
  }, (error) => {
    console.error("Firestore Sellers Subscription Error:", error);
  });
  return unsubscribe;
}

export async function saveSellerToFirestore(seller: any): Promise<void> {
  const path = `seller_applications/${seller.id}`;
  try {
    await setDoc(doc(db, 'seller_applications', seller.id), cleanUndefined(seller));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSellerFromFirestore(id: string): Promise<void> {
  const path = `seller_applications/${id}`;
  try {
    await deleteDoc(doc(db, 'seller_applications', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// 5. DELIVERY RUN AUDIT LOG RECORDS METHODS
export async function registerOrderAuditInFirestore(audit: any): Promise<void> {
  const path = `delivery_audits/${audit.id || audit.orderId}`;
  try {
    await setDoc(doc(db, 'delivery_audits', audit.id || audit.orderId), cleanUndefined(audit));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToDeliveryAudits(onUpdate: (audits: any[]) => void): () => void {
  const path = 'delivery_audits';
  const unsubscribe = onSnapshot(collection(db, path), (snapshot) => {
    const list: any[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      list.push({ id: docSnap.id, ...data });
    });
    // Sort audits by timestamp descending
    list.sort((a, b) => {
      const tsA = typeof a.timestamp === 'number' ? a.timestamp : Number(a.timestamp) || 0;
      const tsB = typeof b.timestamp === 'number' ? b.timestamp : Number(b.timestamp) || 0;
      return tsB - tsA;
    });
    onUpdate(list);
  }, (error) => {
    console.error("Firestore Delivery Audits Subscription Error:", error);
  });
  return unsubscribe;
}



