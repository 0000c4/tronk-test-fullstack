<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-header">
        <h1>Todo App</h1>
        <p>Sign in to manage your tasks</p>
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label for="email">Email</label>
          <input
            id="email"
            v-model="email"
            type="email"
            placeholder="Enter your email"
            :class="{ 'input-error': validationErrors.email || authError }"
            required
          />
          <span v-if="validationErrors.email" class="error-text">{{ validationErrors.email }}</span>
        </div>

        <div class="form-group">
          <label for="password">Password</label>
          <input
            id="password"
            v-model="password"
            type="password"
            placeholder="Enter your password"
            :class="{ 'input-error': validationErrors.password || authError }"
            required
          />
          <span v-if="validationErrors.password" class="error-text">{{ validationErrors.password }}</span>
        </div>

        <div v-if="authError" class="alert alert-error">
          {{ authError }}
        </div>

        <button type="submit" class="btn btn-primary btn-full" :disabled="loading">
          {{ loading ? 'Signing in...' : 'Sign In' }}
        </button>
      </form>

      <div class="login-footer">
        <p>Demo accounts:</p>
        <p class="demo-accounts">
          admin@example.com / password<br />
          user@example.com / password
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: false,
})

const router = useRouter()
const { login, loading, error: authError } = useAuth()

const email = ref('')
const password = ref('')
const validationErrors = ref<Record<string, string>>({})

const validate = () => {
  validationErrors.value = {}
  if (!email.value) validationErrors.value.email = 'Email is required'
  if (!password.value) validationErrors.value.password = 'Password is required'
  return Object.keys(validationErrors.value).length === 0
}

const handleLogin = async () => {
  if (!validate()) return
  const success = await login(email.value, password.value)
  if (success) {
    router.push('/')
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-card {
  background: white;
  border-radius: 16px;
  padding: 40px;
  width: 100%;
  max-width: 420px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-header h1 {
  font-size: 28px;
  font-weight: 700;
  color: #1a1a2e;
  margin-bottom: 8px;
}

.login-header p {
  color: #666;
  font-size: 15px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin-bottom: 6px;
}

.form-group input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 10px;
  font-size: 15px;
  transition: border-color 0.2s;
  outline: none;
}

.form-group input:focus {
  border-color: #667eea;
}

.input-error {
  border-color: #e74c3c !important;
}

.error-text {
  color: #e74c3c;
  font-size: 13px;
  margin-top: 4px;
  display: block;
}

.alert-error {
  background: #fef2f2;
  color: #dc2626;
  padding: 12px 16px;
  border-radius: 10px;
  font-size: 14px;
  margin-bottom: 20px;
  border: 1px solid #fecaca;
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 600;
  transition: all 0.2s;
}

.btn-primary {
  background: #667eea;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #5a6fd6;
  transform: translateY(-1px);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-full {
  width: 100%;
}

.login-footer {
  margin-top: 24px;
  text-align: center;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.login-footer p {
  color: #888;
  font-size: 13px;
  margin-bottom: 4px;
}

.demo-accounts {
  color: #667eea !important;
  font-weight: 500;
  font-size: 13px;
  line-height: 1.6 !important;
}
</style>