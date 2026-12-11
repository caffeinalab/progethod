<!--
  Brand: one CSS 3D block per letter (“Progethod”, or a single “P” block when compact).
-->
<template>
  <div
    class="logo-brand"
    role="img"
    :aria-label="ariaLabel"
    :style="{ fontSize: `${letterSize}px` }"
  >
    <span :key="markText" class="logo-row" aria-hidden="true">
      <span
        v-for="(letter, letterIndex) in letters"
        :key="letterIndex"
        class="logo-slot"
        :style="{
          '--roll-delay': `${letterIndex * rollStaggerMs}ms`,
          '--entrance-delay': `${letterIndex * entranceStaggerMs}ms`,
        }"
      >
        <LogoBlock>
          <span class="logo-letter">{{ letter }}</span>
          <template #top>
            <span class="logo-letter is-hidden-at-rest">{{ letter }}</span>
          </template>
        </LogoBlock>
      </span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'

const props = withDefaults(defineProps<{
  size?: number
  ariaLabel?: string
  /**
   * Force compact “P”.
   * When omitted and `responsive` is true, compact below the `lg` breakpoint.
   */
  wordless?: boolean
  /** Auto-switch compact / full at `lg` (default on). */
  responsive?: boolean
}>(), {
  size: 40,
  ariaLabel: 'Progethod',
  responsive: true,
})

const rollStaggerMs = 55
const entranceStaggerMs = 80

/** Tuned so the tilted row stays inside the 64px nav at the default `size`. */
const wordLetterRatio = 0.5
const compactLetterRatio = 0.62

const isLgUp = useMediaQuery('(min-width: 1024px)')

const isCompact = computed(() => {
  if (props.wordless === true) { return true }
  if (props.wordless === false) { return false }
  if (!props.responsive) { return false }
  return !isLgUp.value
})

const markText = computed(() => (isCompact.value ? 'P' : 'Progethod'))
const letters = computed(() => [...markText.value])

const letterSize = computed(
  () => Math.round(props.size * (isCompact.value ? compactLetterRatio : wordLetterRatio)),
)
</script>

<style scoped>
.logo-brand {
  --edge: 1.05em;
  --face-width: 0.8em;
  display: inline-block;
  flex: none;
  padding: 0.2em 0.2em 0.1em;
  perspective: 30em;
}

.logo-row {
  display: inline-flex;
  gap: 0.07em;
  transform-style: preserve-3d;
  transform: rotateX(-22deg) rotateY(12deg);
}

.logo-slot {
  display: inline-block;
  transform-style: preserve-3d;
  animation: logo-roll-in 1100ms cubic-bezier(0.22, 1, 0.36, 1) var(--entrance-delay, 0ms) backwards;
}

/* No opacity here: fading a block flattens it to 2D until the fade ends. */
@keyframes logo-roll-in {
  from {
    transform: translateY(0.3em) rotateX(-180deg) scale(0);
  }

  to {
    transform: translateY(0) rotateX(0deg) scale(1);
  }
}

.logo-brand:hover {
  --roll: -90deg;
  --top-accent-share: 100%;
}

.logo-letter {
  font-size: 0.8em;
}

.logo-letter.is-hidden-at-rest {
  opacity: 0;
  transition: opacity 300ms ease-out var(--roll-delay, 0ms);
}

.logo-brand:hover .logo-letter.is-hidden-at-rest {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .logo-slot {
    animation: none;
  }

  .logo-letter.is-hidden-at-rest {
    transition: none;
  }
}
</style>
