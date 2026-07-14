<template>
  <div class="container">
    <header class="header">
      <div class="header-left">
        <h1>My Tasks</h1>
        <p v-if="auth.user" class="user-greeting">Welcome, {{ auth.user.name }}</p>
      </div>
      <div class="header-right">
        <button class="btn btn-primary" @click="openCreateModal">+ New Task</button>
        <button class="btn btn-ghost" @click="auth.logout">Logout</button>
      </div>
    </header>

    <!-- Filters -->
    <div class="filters">
      <div class="search-box">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search tasks..."
          @input="onSearchInput"
        />
      </div>

      <div class="filter-group">
        <select v-model="filterStatus" @change="applyFilters">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>

        <select v-model="sortBy" @change="applyFilters">
          <option value="created_at">Newest</option>
          <option value="due_date">Due Date</option>
          <option value="title">Title</option>
          <option value="status">Status</option>
        </select>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="task.loading && !task.tasks.length" class="state-message">
      <div class="spinner"></div>
      <p>Loading tasks...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="task.error" class="state-message error">
      <p>{{ task.error }}</p>
      <button class="btn btn-outline" @click="loadTasks">Retry</button>
    </div>

    <!-- Empty State -->
    <div v-else-if="!task.tasks.length" class="state-message">
      <div class="empty-icon">📋</div>
      <h3>No tasks found</h3>
      <p>Create a new task to get started</p>
      <button class="btn btn-primary" @click="openCreateModal">Create Task</button>
    </div>

    <!-- Task List -->
    <div v-else class="task-list">
      <div
        v-for="t in task.tasks"
        :key="t.id"
        class="task-card"
        :class="{ 'task-completed': t.status === 'completed' }"
      >
        <div class="task-main" @click="openEditModal(t)">
          <div class="task-header">
            <h3 :class="{ 'line-through': t.status === 'completed' }">{{ t.title }}</h3>
            <span class="status-badge" :class="'status-' + t.status">
              {{ statusLabel(t.status) }}
            </span>
          </div>

          <p v-if="t.description" class="task-description">{{ truncate(t.description, 120) }}</p>

          <div class="task-meta">
            <span v-if="t.due_date" class="meta-item">
              📅 {{ t.due_date }}
            </span>
            <span v-if="auth.isAdmin && t.user" class="meta-item">
              👤 {{ t.user.name }}
            </span>
            <span class="meta-item">
              🕐 {{ formatDate(t.created_at) }}
            </span>
          </div>
        </div>

        <div class="task-actions">
          <select
            :value="t.status"
            @change="updateTaskStatus(t, ($event.target as HTMLSelectElement).value)"
            class="status-select"
            @click.stop
          >
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          <button class="btn-icon" title="Edit" @click.stop="openEditModal(t)">✏️</button>
          <button class="btn-icon btn-delete" title="Delete" @click.stop="confirmDelete(t)">🗑️</button>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="task.pagination.last_page > 1" class="pagination">
      <button
        class="btn btn-outline"
        :disabled="task.pagination.current_page <= 1"
        @click="goToPage(task.pagination.current_page - 1)"
      >
        Previous
      </button>
      <span class="page-info">
        Page {{ task.pagination.current_page }} of {{ task.pagination.last_page }}
      </span>
      <button
        class="btn btn-outline"
        :disabled="task.pagination.current_page >= task.pagination.last_page"
        @click="goToPage(task.pagination.current_page + 1)"
      >
        Next
      </button>
    </div>

    <!-- Task Modal -->
    <TaskModal
      v-if="showModal"
      :task="editingTask"
      :loading="task.loading"
      :error="task.error"
      @save="saveTask"
      @close="closeModal"
    />

    <!-- Delete Confirmation Modal -->
    <div v-if="showDeleteConfirm" class="modal-overlay" @click.self="showDeleteConfirm = false">
      <div class="modal">
        <div class="modal-header">
          <h2>Delete Task</h2>
        </div>
        <div class="modal-body">
          <p>Are you sure you want to delete "{{ deletingTask?.title }}"?</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="showDeleteConfirm = false">Cancel</button>
          <button class="btn btn-danger" @click="handleDelete" :disabled="task.loading">
            {{ task.loading ? 'Deleting...' : 'Delete' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: 'auth',
})

const auth = useAuth()
const task = useTasks()
const router = useRouter()

const searchQuery = ref('')
const filterStatus = ref('')
const sortBy = ref('created_at')
const showModal = ref(false)
const editingTask = ref<any>(null)
const showDeleteConfirm = ref(false)
const deletingTask = ref<any>(null)

let searchDebounce: ReturnType<typeof setTimeout> | null = null

const statusLabel = (status: string) => {
  const labels: Record<string, string> = {
    pending: 'Pending',
    in_progress: 'In Progress',
    completed: 'Completed',
  }
  return labels[status] || status
}

const truncate = (text: string, len: number) => {
  return text.length > len ? text.substring(0, len) + '...' : text
}

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString()
}

const loadTasks = () => {
  task.getTasks({
    page: task.pagination.current_page,
    status: filterStatus.value || undefined,
    search: searchQuery.value || undefined,
    sort_by: sortBy.value,
    sort_order: sortBy.value === 'created_at' ? 'desc' : 'asc',
  })
}

const onSearchInput = () => {
  if (searchDebounce) clearTimeout(searchDebounce)
  searchDebounce = setTimeout(() => {
    task.pagination.current_page = 1
    loadTasks()
  }, 400)
}

const applyFilters = () => {
  task.pagination.current_page = 1
  loadTasks()
}

const goToPage = (page: number) => {
  task.pagination.current_page = page
  loadTasks()
}

const openCreateModal = () => {
  editingTask.value = null
  task.error.value = null
  showModal.value = true
}

const openEditModal = (t: any) => {
  editingTask.value = { ...t }
  task.error.value = null
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  editingTask.value = null
  task.error.value = null
}

const saveTask = async (formData: any) => {
  let result
  if (editingTask.value) {
    result = await task.updateTask(editingTask.value.id, formData)
  } else {
    result = await task.createTask(formData)
  }
  if (result) {
    closeModal()
    loadTasks()
  }
}

const updateTaskStatus = async (t: any, newStatus: string) => {
  const result = await task.updateTask(t.id, { status: newStatus })
  if (result) {
    loadTasks()
  }
}

const confirmDelete = (t: any) => {
  deletingTask.value = t
  showDeleteConfirm.value = true
}

const handleDelete = async () => {
  if (!deletingTask.value) return
  const success = await task.deleteTask(deletingTask.value.id)
  if (success) {
    showDeleteConfirm.value = false
    deletingTask.value = null
    loadTasks()
  }
}

// Load tasks on mount
onMounted(() => {
  loadTasks()
})
</script>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 0;
  border-bottom: 1px solid #e0e0e0;
  margin-bottom: 24px;
}

.header h1 {
  font-size: 24px;
  font-weight: 700;
}

.user-greeting {
  color: #666;
  font-size: 14px;
  margin-top: 4px;
}

.header-right {
  display: flex;
  gap: 12px;
  align-items: center;
}

.filters {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.search-box {
  flex: 1;
  min-width: 200px;
}

.search-box input {
  width: 100%;
  padding: 10px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 10px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.search-box input:focus {
  border-color: #667eea;
}

.filter-group {
  display: flex;
  gap: 12px;
}

.filter-group select {
  padding: 10px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 10px;
  font-size: 14px;
  outline: none;
  background: white;
  cursor: pointer;
  min-width: 140px;
}

.filter-group select:focus {
  border-color: #667eea;
}

.state-message {
  text-align: center;
  padding: 60px 20px;
}

.state-message h3 {
  font-size: 20px;
  margin-bottom: 8px;
}

.state-message p {
  color: #666;
  margin-bottom: 16px;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #e0e0e0;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
}

.task-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  gap: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  transition: all 0.2s;
}

.task-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-1px);
}

.task-completed {
  opacity: 0.7;
}

.task-main {
  flex: 1;
  cursor: pointer;
  min-width: 0;
}

.task-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.task-header h3 {
  font-size: 16px;
  font-weight: 600;
  flex: 1;
}

.line-through {
  text-decoration: line-through;
  color: #999;
}

.status-badge {
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.status-pending {
  background: #fff7ed;
  color: #c2410c;
}

.status-in_progress {
  background: #eff6ff;
  color: #1d4ed8;
}

.status-completed {
  background: #f0fdf4;
  color: #15803d;
}

.task-description {
  color: #666;
  font-size: 14px;
  line-height: 1.5;
  margin-bottom: 8px;
}

.task-meta {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.meta-item {
  color: #888;
  font-size: 13px;
}

.task-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.status-select {
  padding: 6px 10px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 13px;
  background: white;
  cursor: pointer;
  outline: none;
}

.status-select:focus {
  border-color: #667eea;
}

.btn-icon {
  background: none;
  border: none;
  font-size: 18px;
  padding: 6px;
  border-radius: 8px;
  transition: background 0.2s;
  line-height: 1;
}

.btn-icon:hover {
  background: #f0f0f0;
}

.btn-delete:hover {
  background: #fef2f2;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  padding: 24px 0;
}

.page-info {
  color: #666;
  font-size: 14px;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.2s;
}

.btn-primary {
  background: #667eea;
  color: white;
}

.btn-primary:hover {
  background: #5a6fd6;
  transform: translateY(-1px);
}

.btn-outline {
  background: white;
  color: #333;
  border: 2px solid #e0e0e0;
}

.btn-outline:hover:not(:disabled) {
  border-color: #667eea;
  color: #667eea;
}

.btn-outline:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-ghost {
  background: transparent;
  color: #666;
}

.btn-ghost:hover {
  background: #f0f0f0;
}

.btn-danger {
  background: #dc2626;
  color: white;
}

.btn-danger:hover:not(:disabled) {
  background: #b91c1c;
}

.btn-danger:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal {
  background: white;
  border-radius: 16px;
  width: 100%;
  max-width: 480px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.modal-header {
  padding: 24px 24px 0;
}

.modal-header h2 {
  font-size: 20px;
  font-weight: 700;
}

.modal-body {
  padding: 24px;
}

.modal-footer {
  padding: 0 24px 24px;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

@media (max-width: 600px) {
  .header {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .task-card {
    flex-direction: column;
  }

  .task-actions {
    justify-content: flex-end;
  }

  .filters {
    flex-direction: column;
  }

  .filter-group {
    flex-wrap: wrap;
  }

  .filter-group select {
    flex: 1;
    min-width: 0;
  }
}
</style>