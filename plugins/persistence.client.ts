import { watch } from 'vue'
import { differenceInDays, parse } from 'date-fns'
import { hydrateFromPersistedData, isPersistSuppressed, type PersistedState } from '~/utils/persistedState'

function migratePillsToPresets() {
  try {
    const raw = window.localStorage.getItem('progethod')
    if (!raw) { return }
    const data = JSON.parse(raw)
    if (data.pills && !data.presets) {
      data.presets = data.pills
      delete data.pills
      window.localStorage.setItem('progethod', JSON.stringify(data))
    }
  } catch { /* empty */ }
}

function migrateFromVuex() {
  try {
    const raw = window.localStorage.getItem('vuex')
    if (!raw) { return }
    const data = JSON.parse(raw)
    if (data.user || data.projects || data.entries) {
      window.localStorage.setItem('progethod', JSON.stringify(data))
      window.localStorage.removeItem('vuex')
    }
  } catch { /* empty */ }
}

export default defineNuxtPlugin(() => {
  migrateFromVuex()
  migratePillsToPresets()

  const userStore = useUserStore()
  const projectsStore = useProjectsStore()
  const presetsStore = usePresetsStore()
  const entriesStore = useEntriesStore()
  const apiDataStore = useApiDataStore()
  const preferencesStore = usePreferencesStore()

  const STORAGE_KEY = 'progethod'

  function loadFromStorage() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) { return }
      hydrateFromPersistedData(JSON.parse(raw))
    } catch { /* empty */ }
  }

  function saveToStorage() {
    if (isPersistSuppressed()) { return }

    const today = new Date()

    const data = {
      user: {
        authToken: userStore.authToken,
        isTokenExpired: userStore.isTokenExpired,
        info: userStore.info,
        hasAuthorizedGCal: userStore.hasAuthorizedGCal,
        jira: userStore.jira,
        gitlab: userStore.gitlab,
        factorial: userStore.factorial,
      },
      projects: {
        updatedAt: projectsStore.updatedAt,
        projects: projectsStore.projects
          .filter(project => !project.deleted || differenceInDays(today, new Date(project.deletedAt!)) < 40),
      },
      presets: {
        updatedAt: presetsStore.updatedAt,
        presets: presetsStore.presets
          .filter(preset => !preset.deleted || differenceInDays(today, new Date(preset.deletedAt!)) < 40),
      },
      entries: {
        entries: entriesStore.entries
          .filter(entry => differenceInDays(today, parse(entry.day, 'yyyy-MM-dd', new Date())) < 30),
      },
      apiData: {
        projects: apiDataStore.projects,
        lastUpdatedAt: apiDataStore.lastUpdatedAt,
      },
      preferences: {
        requireConfirmationOnSubmit: preferencesStore.requireConfirmationOnSubmit,
        selectedBusinessUnitIds: preferencesStore.selectedBusinessUnitIds,
        theme: preferencesStore.theme,
        highContrast: preferencesStore.highContrast,
        durationRoundingMinutes: preferencesStore.durationRoundingMinutes,
        weekLayout: preferencesStore.weekLayout,
        factorialCheckInTypeId: preferencesStore.factorialCheckInTypeId,
        patronDayHistory: preferencesStore.patronDayHistory,
      },
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }

  // Every save writes the whole blob from this tab's memory, so a tab that missed another tab's
  // change would revert it on its next save. Only changed slices are applied, so untouched
  // collections are not reassigned (that would re-trigger the sync PUT for nothing).
  function applyOtherTabChange(event: StorageEvent) {
    if (event.storageArea !== window.localStorage || event.key !== STORAGE_KEY || !event.newValue) { return }
    try {
      const incoming = JSON.parse(event.newValue) as PersistedState
      const previous = (event.oldValue ? JSON.parse(event.oldValue) : {}) as PersistedState
      const changed: PersistedState = {}
      for (const slice of Object.keys(incoming) as Array<keyof PersistedState>) {
        if (JSON.stringify(incoming[slice]) !== JSON.stringify(previous[slice])) {
          Object.assign(changed, { [slice]: incoming[slice] })
        }
      }
      hydrateFromPersistedData(changed)
    } catch { /* empty */ }
  }

  loadFromStorage()
  window.addEventListener('storage', applyOtherTabChange)

  watch(
    () => [
      userStore.$state,
      projectsStore.$state,
      presetsStore.$state,
      entriesStore.$state,
      apiDataStore.$state,
      preferencesStore.$state,
    ],
    saveToStorage,
    { deep: true },
  )
})
