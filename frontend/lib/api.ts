export type CatalogItem = {
  id: string
  name: string
  widthCm: number
  depthCm: number
  price: number
  description: string
  allergens: string[]
  imageUrl?: string
}

export type CatalogBox = {
  id: string
  name: string
  widthCm: number
  depthCm: number
  price: number
}

type Store = { id: string; name: string }

type ApiSweet = {
  id: string
  name: string
  width: number
  height: number
  price: number
  description?: string
  allergies?: string[]
  imageUrl?: string
  inStock: boolean
}

type ApiBox = { id: string; name: string; size: string; price: number; isActive: boolean }

const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/backend-api"
const backendOrigin = process.env.NEXT_PUBLIC_BACKEND_ORIGIN ?? "http://localhost:3001"

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBase}${path}`)
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`)
  }
  return response.json() as Promise<T>
}

function parseSize(size: string): { widthCm: number; depthCm: number } | null {
  const match = size.match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/i)
  if (!match) return null

  return { widthCm: Number(match[1]), depthCm: Number(match[2]) }
}

function toBackendAssetUrl(path?: string): string | undefined {
  if (!path) return undefined
  if (/^https?:\/\//.test(path)) return path
  return `${backendOrigin}${path.startsWith("/") ? path : `/${path}`}`
}

export async function loadCatalog(): Promise<{ items: CatalogItem[]; boxes: CatalogBox[]; store: Store }> {
  const stores = await getJson<Store[]>("/stores")
  const configuredStoreId = process.env.NEXT_PUBLIC_DEFAULT_STORE_ID
  const store = stores.find(({ id }) => id === configuredStoreId) ?? stores[0]

  if (!store) {
    throw new Error("利用可能な店舗がありません")
  }

  const [sweets, boxTypes] = await Promise.all([
    getJson<ApiSweet[]>(`/sweets?storeId=${encodeURIComponent(store.id)}`),
    getJson<ApiBox[]>("/box-types"),
  ])

  const items = sweets
    .filter((sweet) => sweet.inStock && Number.isFinite(sweet.width) && Number.isFinite(sweet.height))
    .map((sweet) => ({
      id: sweet.id,
      name: sweet.name,
      widthCm: sweet.width,
      depthCm: sweet.height,
      price: sweet.price,
      description: sweet.description ?? "",
      allergens: sweet.allergies ?? [],
      imageUrl: toBackendAssetUrl(sweet.imageUrl),
    }))

  const boxes = boxTypes
    .filter((box) => box.isActive)
    .map((box) => {
      const dimensions = parseSize(box.size)
      return dimensions && { id: box.id, name: box.name, price: box.price, ...dimensions }
    })
    .filter((box): box is CatalogBox => Boolean(box))
    .sort((left, right) => left.widthCm * left.depthCm - right.widthCm * right.depthCm)

  if (boxes.length === 0) {
    throw new Error("利用可能な箱がありません")
  }

  return { items, boxes, store }
}
