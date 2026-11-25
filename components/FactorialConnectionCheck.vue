<template>
  <button
    type="button"
    class="w-full flex items-center gap-2 py-2 text-sm text-ink-secondary hover:text-accent-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded disabled:opacity-60"
    :disabled="status === 'loading'"
    :title="detail ?? undefined"
    @click.stop="check"
  >
    <IconLoader v-if="status === 'loading'" :size="20" class="animate-spin shrink-0" />
    <IconPlugConnected v-else :size="20" :stroke-width="1.5" class="shrink-0" />
    <span class="text-left">{{ $t('factorial.check') }}</span>
    <span
      v-if="status === 'ok' || status === 'ko'"
      class="ml-auto text-xs font-semibold px-1.5 py-0.5 rounded border"
      :class="status === 'ok' ? 'text-success border-success' : 'text-danger border-danger'"
    >
      {{ status === 'ok' ? 'OK' : 'KO' }}
    </span>
  </button>
  <p v-if="detail" class="text-xs text-ink-muted pb-2 break-words">{{ detail }}</p>
</template>

<script setup lang="ts">
import { IconLoader, IconPlugConnected } from '@tabler/icons-vue'
import { getFactorialProfile } from '~/utils/factorial'

const { t } = useI18n()

const status = ref<'idle' | 'loading' | 'ok' | 'ko'>('idle')
const detail = ref<string | null>(null)

async function check() {
  status.value = 'loading'
  detail.value = null
  try {
    const profile = await getFactorialProfile()
    status.value = 'ok'
    detail.value = t('factorial.connected_as', { name: profile.fullName || profile.employeeId || '?' })
  } catch (error: any) {
    status.value = 'ko'
    detail.value = error?.data?.message || error?.message || t('factorial.unknown_error')
  }
}
</script>
