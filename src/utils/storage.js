import {
  apiFetchStudents,
  apiCreateStudent,
  apiUpdateStudent,
  apiDeleteStudent,
  apiDeleteAllStudents,
  apiFetchActivities,
  apiCreateActivity,
  apiUpdateActivity,
  apiDeleteActivity,
  apiDeleteAllActivities,
  apiFetchCustomActivityTypes,
  apiCreateCustomActivityType,
  apiDeleteCustomActivityType,
  apiFetchHonors,
  apiCreateHonor,
  apiUpdateHonor,
  apiDeleteHonor,
  apiDeleteAllHonors,
  apiFetchHonorsByStudent,
} from './api'

export async function getStudents() {
  return apiFetchStudents()
}

export async function saveStudents() {
  return Promise.resolve()
}

export async function addStudent(student) {
  return apiCreateStudent(student)
}

export async function updateStudent(id, updatedData) {
  return apiUpdateStudent(id, updatedData)
}

export async function deleteStudent(id) {
  return apiDeleteStudent(id)
}

export async function deleteAllStudents() {
  return apiDeleteAllStudents()
}

export async function getActivities() {
  return apiFetchActivities()
}

export async function saveActivities() {
  return Promise.resolve()
}

export async function addActivity(activity) {
  return apiCreateActivity(activity)
}

export async function updateActivity(id, updatedData) {
  return apiUpdateActivity(id, updatedData)
}

export async function deleteActivity(id) {
  return apiDeleteActivity(id)
}

export async function deleteAllActivities() {
  return apiDeleteAllActivities()
}

export async function getCustomActivityTypes() {
  return apiFetchCustomActivityTypes()
}

export async function addCustomActivityType(name) {
  return apiCreateCustomActivityType(name)
}

export async function deleteCustomActivityType(name) {
  return apiDeleteCustomActivityType(name)
}

export async function getHonors() {
  return apiFetchHonors()
}

export async function addHonor(honor) {
  return apiCreateHonor(honor)
}

export async function updateHonor(id, updatedData) {
  return apiUpdateHonor(id, updatedData)
}

export async function deleteHonor(id) {
  return apiDeleteHonor(id)
}

export async function deleteAllHonors() {
  return apiDeleteAllHonors()
}

export async function getHonorsByStudent(studentId) {
  return apiFetchHonorsByStudent(studentId)
}

export function initDemoData() {
  return Promise.resolve()
}
