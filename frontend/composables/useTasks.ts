import { ref } from 'vue'

export interface Task {
  id: number
  user_id: number
  title: string
  description: string | null
  due_date: string | null
  status: 'pending' | 'in_progress' | 'completed'
  created_at: string
  updated_at: string
  user?: { id: number; name: string }
}

export interface PaginatedResponse {
  data: Task[]
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export const useTasks = () => {
  const config = useRuntimeConfig()
  const token = useCookie('auth-token')
  const tasks = ref<Task[]>([])
  const pagination = ref({ current_page: 1, last_page: 1, per_page: 15, total: 0 })
  const loading = ref(false)
  const error = ref<string | null>(null)

  const headers = () => ({
    Authorization: `Bearer ${token.value}`,
    'Content-Type': 'application/json',
  })

  const getTasks = async (params: Record<string, any> = {}) => {
    loading.value = true
    error.value = null
    try {
      const query = new URLSearchParams()
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          query.append(key, String(value))
        }
      })
      const { data, error: fetchError } = await useFetch(
        `${config.public.apiBase}/tasks?${query.toString()}`,
        {
          headers: headers(),
        }
      )
      if (fetchError.value) {
        error.value = 'Failed to load tasks'
        return
      }
      const result = data.value as unknown as PaginatedResponse
      tasks.value = result.data
      pagination.value = {
        current_page: result.current_page,
        last_page: result.last_page,
        per_page: result.per_page,
        total: result.total,
      }
    } catch (e) {
      error.value = 'Failed to load tasks'
    } finally {
      loading.value = false
    }
  }

  const createTask = async (taskData: Partial<Task>) => {
    loading.value = true
    error.value = null
    try {
      const { data, error: createError } = await useFetch(`${config.public.apiBase}/tasks`, {
        method: 'POST',
        headers: headers(),
        body: taskData,
      })
      if (createError.value) {
        const err = createError.value as any
        error.value = err?.data?.message || 'Failed to create task'
        return null
      }
      const result = data.value as any
      return result.task as Task
    } catch (e) {
      error.value = 'Failed to create task'
      return null
    } finally {
      loading.value = false
    }
  }

  const updateTask = async (id: number, taskData: Partial<Task>) => {
    loading.value = true
    error.value = null
    try {
      const { data, error: updateError } = await useFetch(`${config.public.apiBase}/tasks/${id}`, {
        method: 'PUT',
        headers: headers(),
        body: taskData,
      })
      if (updateError.value) {
        const err = updateError.value as any
        error.value = err?.data?.message || 'Failed to update task'
        return null
      }
      const result = data.value as any
      return result.task as Task
    } catch (e) {
      error.value = 'Failed to update task'
      return null
    } finally {
      loading.value = false
    }
  }

  const deleteTask = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      const { error: deleteError } = await useFetch(`${config.public.apiBase}/tasks/${id}`, {
        method: 'DELETE',
        headers: headers(),
      })
      if (deleteError.value) {
        const err = deleteError.value as any
        error.value = err?.data?.message || 'Failed to delete task'
        return false
      }
      return true
    } catch (e) {
      error.value = 'Failed to delete task'
      return false
    } finally {
      loading.value = false
    }
  }

  return {
    tasks,
    pagination,
    loading,
    error,
    getTasks,
    createTask,
    updateTask,
    deleteTask,
  }
}