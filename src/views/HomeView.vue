<!-- src/views/HomeView.vue -->
<template>
  <div class="min-h-screen bg-[#0b0e12] text-white p-6">
    <h1 class="text-3xl font-semibold mb-4">Mine Map</h1>

    <div class="flex gap-6">
      <!-- LEFT: map -->
      <div class="flex-1">
        <div class="flex items-center gap-3 mb-4">
          <button class="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-600 transition disabled:opacity-60"
            @click="beginHazard" :disabled="isMarking">
            Mark a Safety Hazard
          </button>

          <button class="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 transition disabled:opacity-60"
            @click="beginProgress" :disabled="isMarking">
            Mark Progress
          </button>

          <button class="px-4 py-2 rounded-md bg-[#1b2331] border border-[#2a354b] hover:bg-[#222c3e] transition"
            @click="$emit('add-safety-node')">
            Add a Safety Node
          </button>

          <label class="flex items-center gap-2 ml-4 text-sm" v-if="markType === 'Hazard'">
            <span class="opacity-70">Hazard Level:</span>
            <select v-model="hazardLevel" class="bg-[#161a22] border border-[#22293a] rounded-md px-2 py-1">
              <option v-for="lvl in levels" :key="lvl" :value="lvl">{{ lvl }}</option>
            </select>
          </label>

          <div v-if="isMarking" class="ml-auto text-amber-300 text-sm">
            Click on the map to place the pin…
          </div>
        </div>

        <!-- Map -->
        <div class="rounded-xl bg-[#0f131a] border border-[#1c2433] shadow-lg overflow-hidden">
          <div ref="wrapEl" class="relative grid place-items-center"
            :class="isMarking ? 'cursor-crosshair' : 'cursor-default'" style="height:560px" @click="onMapClick">
            <img ref="imgEl" :src="mapUrl" alt="Mine Map" class="max-w-full max-h-full object-contain select-none block"
              draggable="false" @load="recomputeDrawBox" @error="onImgError" />

            <!-- Saved pins -->
            <button v-for="pin in pins"
              :key="pin._id ?? `${pin.type}-${pin.coordinates.x}-${pin.coordinates.y}-${pin.createdAt ?? ''}`"
              class="absolute -translate-x-1/2 -translate-y-full" :style="pinPxStyle(pin.coordinates)"
              @click.stop="select(pin)" :title="pin.type === 'Hazard' ? `Hazard (${pin.hazardLevel})` : 'Progress'">
              <template v-if="pin.type === 'Hazard'">
                <div class="w-6 h-6 rounded-full border-2 grid place-items-center shadow-md"
                  :class="ringClass(pin.hazardLevel)">
                  <div class="w-3 h-3 rounded-full" :class="dotClass(pin.hazardLevel)"></div>
                </div>
              </template>

              <template v-else-if="pin.type === 'Progress'">
                <div class="w-6 h-6 rounded-full border-2 grid place-items-center
                         border-green-500 bg-green-500 text-xs font-bold text-white">
                  P
                </div>
              </template>
            </button>

            <!-- Pending pin (while placing) -->
            <div v-if="pending" class="absolute -translate-x-1/2 -translate-y-full"
              :style="pinPxStyle(pending.coordinates)">
              <template v-if="markType === 'Hazard'">
                <div class="w-6 h-6 rounded-full border-2 grid place-items-center" :class="ringClass(hazardLevel)">
                  <div class="w-3 h-3 rounded-full" :class="dotClass(hazardLevel)"></div>
                </div>
              </template>
              <template v-else-if="markType === 'Progress'">
                <div
                  class="w-6 h-6 rounded-full border-2 grid place-items-center border-green-500 bg-green-500 text-xs font-bold text-white">
                  P
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT: details -->
      <aside class="w-[380px] bg-[#0f131a] border border-[#1c2433] rounded-xl p-4">
        <h2 class="text-xl font-semibold mb-3">Pin Details</h2>

        <!-- List -->
        <div v-if="pins.length" class="mb-4 max-h-40 overflow-auto pr-1 space-y-2">
          <button v-for="pin in pins"
            :key="'row-' + (pin._id ?? `${pin.type}-${pin.coordinates.x}-${pin.coordinates.y}-${pin.createdAt ?? ''}`)"
            class="w-full flex items-center justify-between rounded-md border border-[#1c2433] bg-[#0b1018] px-2 py-2 hover:bg-[#121a28] text-left"
            @click="select(pin)">
            <span class="flex items-center gap-2 text-sm">
              <span v-if="pin.type === 'Hazard'" class="inline-block w-2.5 h-2.5 rounded-full"
                :class="dotClass(pin.hazardLevel)" />
              <span v-else class="inline-block w-2.5 h-2.5 rounded-full bg-green-500" />
              ({{ pin.coordinates.x.toFixed(1) }}%, {{ pin.coordinates.y.toFixed(1) }}%)
            </span>
            <span class="text-xs opacity-70">{{ pin.type }}</span>
          </button>
        </div>

        <!-- Loading -->
        <p v-if="loadingSelected" class="text-sm text-slate-400 mb-2">Loading details…</p>

        <!-- Editor -->
        <template v-if="pending">
          <div class="text-sm mb-2 opacity-70">Type: {{ markType }}</div>
          <div class="text-sm mb-3">
            Coordinates: {{ pending.coordinates.x.toFixed(2) }}%, {{ pending.coordinates.y.toFixed(2) }}%
          </div>

          <textarea v-model="description"
            class="w-full min-h-[120px] bg-[#161a22] border border-[#22293a] rounded-md p-2 text-sm"
            placeholder="Add notes..."></textarea>

          <div v-if="markType === 'Progress'" class="mt-3">
            <label class="block text-sm mb-1 opacity-80">Mined Value</label>
            <input type="number" v-model.number="mined"
              class="w-full bg-[#161a22] border border-[#22293a] rounded-md p-2 text-sm" />
          </div>

          <div class="mt-4 space-y-3">
            <div>
              <label class="block text-sm mb-1 opacity-80">Attach Images (max 5)</label>
              <input type="file" accept="image/*" multiple @change="pickImages" />
              <div v-if="images.length" class="text-xs mt-1 opacity-60">{{ images.length }} selected</div>
            </div>

            <div>
              <label class="block text-sm mb-1 opacity-80">Attach Voice Note (optional)</label>
              <input type="file" accept="audio/*" @change="pickVoice" />
              <div v-if="voiceNote" class="text-xs mt-1 opacity-60">Voice note attached</div>
            </div>

            <div class="flex gap-2">
              <button class="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 transition"
                :disabled="isSubmitting" @click="save">
                {{ isSubmitting ? 'Saving…' : 'Save Pin Details' }}
              </button>
              <button class="px-4 py-2 rounded-md bg-[#1b2331] hover:bg-[#222c3e] border border-[#2a354b] transition"
                :disabled="isSubmitting" @click="resetForm">
                Cancel
              </button>
            </div>

            <p v-if="errorMsg" class="text-red-400 text-sm mt-2">{{ errorMsg }}</p>
            <p v-if="successMsg" class="text-emerald-400 text-sm mt-2">{{ successMsg }}</p>
          </div>
        </template>

        <!-- Viewer -->
        <template v-else-if="selected">
          <div class="text-sm mb-2 opacity-70">Type: {{ selected.type }}</div>
          <div v-if="selected.type === 'Hazard'" class="text-sm mb-1">
            Hazard Level: {{ selected.hazardLevel }}
          </div>
          <div v-if="selected.type === 'Progress'" class="text-sm mb-1">
            Mined: {{ selected.mined }}
          </div>
          <div class="text-sm mb-2">
            Coordinates: {{ selected.coordinates.x.toFixed(2) }}%, {{ selected.coordinates.y.toFixed(2) }}%
          </div>

          <div class="text-sm mb-3">
            Notes:
            <span v-if="selected.description">{{ selected.description }}</span>
            <span v-else class="opacity-50">None</span>
          </div>

          <!-- MEDIA -->
          <div v-if="(selected.images && selected.images.length) || selected.voiceNote" class="space-y-3">
            <div v-if="selected.images && selected.images.length">
              <div class="text-sm font-medium mb-1">Images</div>
              <div class="grid grid-cols-3 gap-2">
                <a v-for="(imgSrc, i) in selected.images" :key="imgSrc + i" :href="imgSrc" target="_blank"
                  rel="noopener" class="block">
                  <img :src="imgSrc" alt="Attached"
                    class="w-full h-24 object-contain bg-[#0b1018] border border-[#1c2433] rounded-md" loading="lazy" />
                </a>
              </div>
            </div>

            <div v-if="selected.voiceNote">
              <div class="text-sm font-medium mb-1">Voice Note</div>
              <audio :src="selected.voiceNote" controls class="w-full"></audio>
            </div>
          </div>
        </template>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import type { AxiosError } from 'axios'
import { api, fetchMineMapWithPins, getHazardPin } from '@/lib/api'
import { useAuthStore } from '@/stores/auth'

/** Types */
type HazardLevel = 'Yellow' | 'Orange' | 'Red'
type PercentPoint = { x: number; y: number }
interface PinBase {
  _id?: string
  type: 'Hazard' | 'Progress'
  coordinates: PercentPoint
  description?: string
  createdAt?: string
  images?: string[]        // NEW: display support
  voiceNote?: string       // NEW: display support
}
interface HazardPin extends PinBase {
  type: 'Hazard'
  hazardLevel: HazardLevel
}
interface ProgressPin extends PinBase {
  type: 'Progress'
  mined: number
}
type Pin = HazardPin | ProgressPin

/** UI helpers */
const levels: HazardLevel[] = ['Yellow', 'Orange', 'Red']
const dotClass = (lvl: HazardLevel) =>
  ({ Yellow: 'bg-yellow-400', Orange: 'bg-orange-500', Red: 'bg-red-600' }[lvl])
const ringClass = (lvl: HazardLevel) =>
  ({ Yellow: 'border-yellow-400', Orange: 'border-orange-500', Red: 'border-red-600' }[lvl])
const readErr = (e: unknown): string => {
  const ax = e as AxiosError<{ message?: string }>
  return ax?.response?.data?.message || ax?.response?.statusText || (ax?.message ?? 'Request failed')
}

const auth = useAuthStore()
const FALLBACK_MAP = 'https://dummyimage.com/1200x800/111/aaa&text=Mine+Map'
const remoteMap = ref<string | null>(null)
const mapUrl = computed(() => remoteMap.value || auth.user?.mineMapUrl || FALLBACK_MAP)
const wrapEl = ref<HTMLDivElement | null>(null)
const imgEl = ref<HTMLImageElement | null>(null)

const pins = ref<Pin[]>([])
const selected = ref<Pin | null>(null)
const loadingSelected = ref(false)

const isMarking = ref(false)
const markType = ref<'Hazard' | 'Progress' | null>(null)
const hazardLevel = ref<HazardLevel>('Yellow')
const pending = ref<{ type: 'Hazard' | 'Progress'; coordinates: PercentPoint } | null>(null)
const description = ref('')
const mined = ref<number | null>(null)
const images = ref<File[]>([])
const voiceNote = ref<File | null>(null)
const isSubmitting = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

/** Map sizing / % <-> px */
const drawBox = ref({ offX: 0, offY: 0, drawW: 1, drawH: 1 })
function recomputeDrawBox() {
  const wrap = wrapEl.value?.getBoundingClientRect()
  const img = imgEl.value
  if (!wrap || !img) return
  const natW = img.naturalWidth || 1
  const natH = img.naturalHeight || 1
  const scale = Math.min(wrap.width / natW, wrap.height / natH)
  const drawW = natW * scale
  const drawH = natH * scale
  drawBox.value = { offX: (wrap.width - drawW) / 2, offY: (wrap.height - drawH) / 2, drawW, drawH }
}

function onImgError(e: Event) {
  const img = e.target as HTMLImageElement
  img.src = FALLBACK_MAP
}

const pinPxStyle = (p: PercentPoint) => {
  const { offX, offY, drawW, drawH } = drawBox.value
  return { left: `${offX + (p.x / 100) * drawW}px`, top: `${offY + (p.y / 100) * drawH}px` }
}

/** Initial load: map + pins */
onMounted(async () => {
  try {
    const raw = await fetchMineMapWithPins()
    if (raw?.mineMap) remoteMap.value = raw.mineMap
    if (Array.isArray(raw?.pins)) {
      pins.value = raw.pins
        .map((p: any): Pin | null => {
          if (p.type === 'Hazard') {
            return {
              _id: p._id,
              type: 'Hazard',
              hazardLevel: (p.hazardLevel ?? 'Yellow') as HazardLevel,
              coordinates: { x: Number(p.coordinates.x), y: Number(p.coordinates.y) },
              description: p.description,
              createdAt: p.createdAt,
              images: p.images ?? [],
              voiceNote: p.voiceNote ?? '',
            }
          } else if (p.type === 'Progress') {
            return {
              _id: p._id,
              type: 'Progress',
              mined: Number(p.mined),
              coordinates: { x: Number(p.coordinates.x), y: Number(p.coordinates.y) },
              description: p.description,
              createdAt: p.createdAt,
              images: p.images ?? [],
              voiceNote: p.voiceNote ?? '',
            }
          }
          return null
        })
        .filter(Boolean) as Pin[]
    }
  } catch {
    // ignore
  }
  requestAnimationFrame(recomputeDrawBox)
  window.addEventListener('resize', recomputeDrawBox)
})
onBeforeUnmount(() => window.removeEventListener('resize', recomputeDrawBox))

/** Actions */
const beginHazard = () => {
  isMarking.value = true
  markType.value = 'Hazard'
  pending.value = null
  selected.value = null
}
const beginProgress = () => {
  isMarking.value = true
  markType.value = 'Progress'
  pending.value = null
  selected.value = null
}

/** SELECT: fetch full details for hazards (desc, images, voiceNote) */
const select = async (pin: Pin) => {
  pending.value = null
  selected.value = null

  // For progress pins or pins without id, just show local data
  if (pin.type !== 'Hazard' || !pin._id) {
    selected.value = pin
    return
  }

  loadingSelected.value = true
  try {
    const fresh = await getHazardPin(pin._id)
    if (fresh) {
      selected.value = {
        _id: fresh._id ?? pin._id,
        type: 'Hazard',
        hazardLevel: (fresh.hazardLevel ?? pin.hazardLevel ?? 'Yellow') as HazardLevel,
        coordinates: {
          x: Number(fresh.coordinates?.x ?? pin.coordinates.x),
          y: Number(fresh.coordinates?.y ?? pin.coordinates.y),
        },
        description: fresh.description ?? pin.description,
        createdAt: fresh.createdAt ?? pin.createdAt,
        images: Array.isArray(fresh.images) ? fresh.images : (pin as any).images ?? [],
        voiceNote: fresh.voiceNote ?? (pin as any).voiceNote ?? '',
      }
    } else {
      selected.value = pin
    }
  } catch (e) {
    console.warn('Failed to fetch hazard pin:', readErr(e))
    selected.value = pin
  } finally {
    loadingSelected.value = false
  }
}

const onMapClick = (e: MouseEvent) => {
  if (!isMarking.value || !wrapEl.value || !markType.value) return
  const wrap = wrapEl.value.getBoundingClientRect()
  const { offX, offY, drawW, drawH } = drawBox.value
  const cx = e.clientX - wrap.left
  const cy = e.clientY - wrap.top
  const localX = Math.max(0, Math.min(cx - offX, drawW))
  const localY = Math.max(0, Math.min(cy - offY, drawH))
  const px = (localX / drawW) * 100
  const py = (localY / drawH) * 100
  pending.value = { type: markType.value, coordinates: { x: Number(px), y: Number(py) } }
  isMarking.value = false
}

const pickImages = (ev: Event) => {
  const f = (ev.target as HTMLInputElement).files
  if (f) images.value = Array.from(f).slice(0, 5)
}
const pickVoice = (ev: Event) => {
  voiceNote.value = (ev.target as HTMLInputElement).files?.[0] ?? null
}

const save = async () => {
  if (!pending.value || !markType.value) return
  errorMsg.value = ''
  successMsg.value = ''
  isSubmitting.value = true
  try {
    const { x, y } = pending.value.coordinates
    const fd = new FormData()
    fd.append('type', markType.value)
    fd.append('coordinates', JSON.stringify({ x, y }))
    fd.append('coordinates[x]', String(x))
    fd.append('coordinates[y]', String(y))
    if (description.value) fd.append('description', description.value)
    images.value.forEach((img) => fd.append('images', img))
    if (voiceNote.value) fd.append('voiceNote', voiceNote.value)

    let url = ''
    if (markType.value === 'Hazard') {
      fd.append('hazardLevel', hazardLevel.value)
      url = '/pins/hazard'
    } else if (markType.value === 'Progress') {
      if (mined.value == null) throw new Error('Mined value required')
      fd.append('mined', String(mined.value))
      url = '/pins/progress'
    }

    const res = await api.post(url, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    let created: Pin
    if (markType.value === 'Hazard') {
      created = {
        _id: res?.data?.pin?._id ?? res?.data?._id,
        type: 'Hazard',
        hazardLevel: (res?.data?.pin?.hazardLevel ?? hazardLevel.value) as HazardLevel,
        coordinates: {
          x: Number(res?.data?.pin?.coordinates?.x ?? x),
          y: Number(res?.data?.pin?.coordinates?.y ?? y),
        },
        description: res?.data?.pin?.description ?? description.value,
        createdAt: res?.data?.pin?.createdAt ?? new Date().toISOString(),
        images: res?.data?.pin?.images ?? [],
        voiceNote: res?.data?.pin?.voiceNote ?? '',
      }
    } else {
      created = {
        _id: res?.data?.pin?._id ?? res?.data?._id,
        type: 'Progress',
        mined: Number(res?.data?.pin?.mined ?? mined.value),
        coordinates: {
          x: Number(res?.data?.pin?.coordinates?.x ?? x),
          y: Number(res?.data?.pin?.coordinates?.y ?? y),
        },
        description: res?.data?.pin?.description ?? description.value,
        createdAt: res?.data?.pin?.createdAt ?? new Date().toISOString(),
        images: res?.data?.pin?.images ?? [],
        voiceNote: res?.data?.pin?.voiceNote ?? '',
      }
    }
    pins.value.push(created)
    selected.value = created
    successMsg.value = `${markType.value} pin added successfully.`
    resetForm()
  } catch (e) {
    errorMsg.value = readErr(e)
  } finally {
    isSubmitting.value = false
  }
}

const resetForm = () => {
  isMarking.value = false
  markType.value = null
  pending.value = null
  description.value = ''
  mined.value = null
  images.value = []
  voiceNote.value = null
}
</script>

<style scoped>
img[alt="Mine Map"] {
  background: radial-gradient(ellipse at center, #0b0f16 0%, #0b0e12 70%);
}

img::selection {
  background: transparent;
}
</style>
