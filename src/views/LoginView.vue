<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { loginSuperAdmin } from '@/lib/api'
import { EyeIcon, EyeSlashIcon } from '@heroicons/vue/24/outline'

// ----------------- State -----------------
const router = useRouter()
const auth = useAuthStore()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const isSubmitting = ref(false)

const canSubmit = computed(() => {
  return email.value.trim() !== '' && password.value.trim() !== ''
})

// ----------------- Handlers -----------------
async function onSubmit(): Promise<void> {
  if (!canSubmit.value || isSubmitting.value) return
  isSubmitting.value = true

  try {
    const data = await loginSuperAdmin({
      email: email.value.trim(),
      password: password.value,
    })

    // Backend response typing
    interface Tokens {
      accessToken: string
      refreshToken: string
    }
    interface LoginResponse {
      superAdmin: {
        id: string
        email: string
        name?: string
      }
      tokens: Tokens
    }

    const response = data as LoginResponse

    const accessToken = response.tokens?.accessToken
    const refreshToken = response.tokens?.refreshToken

    if (!accessToken) {
      throw new Error('No access token returned from server')
    }

    // Save session in Pinia store
    auth.setSession({
      user: response.superAdmin ?? null,
      accessToken,
      refreshToken,
    })

    console.log('🔑 Access token saved:', accessToken)

    // Redirect to home/dashboard
    router.push({ name: 'home' })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Login failed'
    alert(msg)
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-black flex items-center justify-center px-4">
    <div class="w-full max-w-lg bg-neutral-900 rounded-2xl shadow-xl p-10">
      <h1 class="text-3xl font-bold text-center text-white mb-10">Karvox</h1>

      <form @submit.prevent="onSubmit" class="space-y-6">
        <!-- Email -->
        <input v-model="email" type="email" placeholder="Email" autocomplete="email"
          class="w-full rounded-lg bg-neutral-800 border border-neutral-700 px-5 py-4 text-lg text-white placeholder:text-neutral-400 focus:border-orange-500 outline-none" />

        <!-- Password with toggle -->
        <div class="relative">
          <input v-model="password" :type="showPassword ? 'text' : 'password'" placeholder="Password"
            autocomplete="current-password"
            class="w-full rounded-lg bg-neutral-800 border border-neutral-700 px-5 py-4 text-lg text-white placeholder:text-neutral-400 focus:border-orange-500 outline-none pr-12" />
          <button type="button" @click="showPassword = !showPassword"
            class="absolute inset-y-0 right-4 flex items-center text-neutral-400 hover:text-orange-400">
            <EyeIcon v-if="showPassword" class="h-6 w-6" />
            <EyeSlashIcon v-else class="h-6 w-6" />
          </button>
        </div>

        <div class="text-right">
          <button type="button" class="text-sm text-orange-400 hover:text-orange-300">
            Forgot Password?
          </button>
        </div>

        <!-- Submit -->
        <button type="submit" :disabled="!canSubmit || isSubmitting"
          class="w-full rounded-lg bg-orange-600 px-6 py-4 text-lg font-semibold text-white transition hover:bg-orange-500 disabled:opacity-50 disabled:cursor-not-allowed">
          {{ isSubmitting ? 'Logging in…' : 'Login' }}
        </button>
      </form>
    </div>
  </div>
</template>
