// src/main.ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import App from './App.vue'
import router from './router'
import './index.css'

const app = createApp(App)

// ✅ Enable persisted state
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)

app.use(pinia)
app.use(router)
app.mount('#app')

// 🔑 (Optional) Log to confirm rehydration
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()
console.log('Auth store after rehydration:', auth.$state)
