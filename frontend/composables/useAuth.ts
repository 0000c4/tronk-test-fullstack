import { ref, computed } from 'vue'
import { navigateTo } from 'nuxt/app'

export const useAuth = () => {
  const config = useRuntimeConfig()
  const token = useCookie('auth-token')
  const user = ref<any>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const isAuthenticated = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')

  const fetchUser = async () => {
    if (!token.value) return
    try {
      const { data, error: fetchError } = await useFetch(`${config.public.apiBase}/user`, {
        headers: {
          Authorization: `Bearer ${token.value}`,
        },
      })
      if (fetchError.value) {
        if (fetchError.value.statusCode === 401) {
          token.value = null
          user.value = null
        }
        return
      }
      user.value = (data.value as any)?.user
    } catch (e) {
      console.error('Failed to fetch user:', e)
    }
  }

  const login = async (email: string, password: string) => {
    loading.value = true
    error.value = null
    try {
      const { data, error: loginError } = await useFetch(`${config.public.apiBase}/auth/login`, {
        method: 'POST',
        body: { email, password },
      })
      if (loginError.value) {
        const err = loginError.value as any
        error.value = err?.data?.message || 'Login failed'
        return false
      }
      const result = data.value as any
      token.value = result.token
      user.value = result.user
      return true
    } catch (e: any) {
      error.value = e?.message || 'Login failed'
      return false
    } finally {
      loading.value = false
    }
  }

  const logout = async () => {
    try {
      await useFetch(`${config.public.apiBase}/auth/logout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token.value}`,
        },
      })
    } catch (e) {
      // ignore logout errors
    }
    token.value = null
    user.value = null
    navigateTo('/login')
  }

  return {
    token,
    user,
    loading,
    error,
    isAuthenticated,
    isAdmin,
    login,
    logout,
    fetchUser,
  }
}