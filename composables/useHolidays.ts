import { withPatronDays, type Holiday } from '~/utils/patronDay'

/** Public holidays from `/api/holidays` merged with the user's patron days. */
export function useHolidays() {
  const api = useApi()
  const preferencesStore = usePreferencesStore()
  const { t } = useI18n()

  const publicHolidays = ref<Holiday[]>([])
  const fetchFailed = ref(false)

  const holidays = computed(() =>
    withPatronDays(publicHolidays.value, preferencesStore.patronDayHistory, t('patron_day.holiday_name')),
  )

  async function fetchHolidays() {
    try {
      const response = await api.$get<{ data: Holiday[] }>('holidays')
      publicHolidays.value = response?.data || []
      fetchFailed.value = false
    } catch (error) {
      // Patron days stay listed: they do not depend on the public calendar.
      console.warn('[holidays] public holidays fetch failed', error)
      publicHolidays.value = []
      fetchFailed.value = true
    }
  }

  return { holidays, fetchFailed, fetchHolidays }
}
