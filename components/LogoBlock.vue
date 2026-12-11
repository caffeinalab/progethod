<!--
  Box whose depth equals its height, so a quarter roll (`--roll: -90deg`) lands the top face in front.
  Set `--top-accent-share: 100%` together with the roll: the top face then takes the front shade as it arrives.
  Sized by the front face content; `--edge` sets height and depth.
-->
<template>
  <span class="logo-block">
    <span class="logo-block-face is-front"><slot /></span>
    <span class="logo-block-face is-top"><slot name="top" /></span>
    <span class="logo-block-face is-back" />
    <span class="logo-block-face is-right" />
    <span class="logo-block-face is-left" />
  </span>
</template>

<style scoped>
.logo-block {
  --half: calc(var(--edge) / 2);
  position: relative;
  display: inline-block;
  transform-style: preserve-3d;
  transform: rotateX(var(--roll, 0deg));
  transition: transform 800ms cubic-bezier(0.22, 1, 0.36, 1) var(--roll-delay, 0ms);
}

.logo-block-face {
  position: absolute;
  display: grid;
  place-items: center;
  border-radius: 0.05em;
  color: var(--color-ink-inverse);
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
}

.logo-block-face.is-front {
  position: relative;
  height: var(--edge);
  min-width: var(--face-width, auto);
  padding: 0 var(--face-padding, 0);
  background: var(--color-accent);
  transform: translateZ(var(--half));
}

.logo-block-face.is-top {
  inset: auto 0 100%;
  height: var(--edge);
  background: color-mix(in oklab, var(--color-accent) var(--top-accent-share, 84%), white);
  transform-origin: bottom center;
  transform: translateZ(var(--half)) rotateX(90deg);
  transition: background-color 800ms cubic-bezier(0.22, 1, 0.36, 1) var(--roll-delay, 0ms);
}

.logo-block-face.is-back {
  inset: 0;
  background: color-mix(in oklab, var(--color-accent) 84%, white);
  transform: translateZ(calc(var(--half) * -1)) rotateY(180deg);
}

.logo-block-face.is-right {
  inset: 0 auto 0 100%;
  width: var(--edge);
  background: color-mix(in oklab, var(--color-accent) 62%, black);
  transform-origin: left center;
  transform: translateZ(var(--half)) rotateY(90deg);
}

.logo-block-face.is-left {
  inset: 0 100% 0 auto;
  width: var(--edge);
  background: color-mix(in oklab, var(--color-accent) 62%, black);
  transform-origin: right center;
  transform: translateZ(var(--half)) rotateY(-90deg);
}

@media (prefers-reduced-motion: reduce) {
  .logo-block,
  .logo-block-face.is-top {
    transition: none;
  }
}
</style>
