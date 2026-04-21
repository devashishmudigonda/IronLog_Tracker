import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  levelInfo: () => api.get('/auth/level'),
}

export const exercisesApi = {
  list: () => api.get('/exercises'),
  createCustom: (data) => api.post('/exercises/custom', data),
}

export const workoutsApi = {
  create: (data) => api.post('/workouts', data),
  get: (id) => api.get(`/workouts/${id}`),
  addExercises: (id, data) => api.post(`/workouts/${id}/exercises`, data),
  complete: (id) => api.post(`/workouts/${id}/complete`),
  delete: (id) => api.post(`/workouts/${id}/delete`),
  like: (id) => api.post(`/workouts/${id}/like`),
  getComments: (id) => api.get(`/workouts/${id}/comments`),
  addComment: (id, content) => api.post(`/workouts/${id}/comments`, { content }),
}

export const setsApi = {
  add: (workoutExerciseId, data) => api.post(`/workout-exercises/${workoutExerciseId}/sets`, data),
  complete: (setId) => api.post(`/sets/${setId}/complete`),
  update: (setId, data) => api.put(`/sets/${setId}`, data),
  delete: (setId) => api.delete(`/sets/${setId}`),
}

export const feedApi = {
  getFeed: () => api.get('/feed'),
  explore: () => api.get('/explore'),
}

export const usersApi = {
  getUser: (id) => api.get(`/users/${id}`),
  getUserWorkouts: (id) => api.get(`/users/${id}/workouts`),
  follow: (id) => api.post(`/users/${id}/follow`),
}

export const analyticsApi = {
  getCalendar: (year, month) => api.get('/analytics/calendar', { params: { year, month } }),
  getWeekMuscles: () => api.get('/analytics/muscles/week'),
  getWorkoutMuscles: (workoutId) => api.get(`/workouts/${workoutId}/muscles`),
}

export default api
