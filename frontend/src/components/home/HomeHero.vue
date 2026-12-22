<template>
  <section
    class="hero"
    :aria-label="t('home.showcase')"
    @keydown.left.prevent="step(-1)"
    @keydown.right.prevent="step(1)"
    @touchstart.passive="touchStart = $event.touches[0]"
    @touchend.passive="onTouchEnd"
  >
    <div class="stage" aria-hidden="true">
      <div class="orbit"></div>
      <Transition name="portrait">
        <img
          :key="active.id"
          :src="active.art"
          alt=""
          class="art"
          :class="active.id"
          fetchpriority="high"
          draggable="false"
        />
      </Transition>
    </div>

    <div class="hero-frame">
      <div class="intro" aria-live="polite" aria-atomic="true">
        <div :key="active.topic" class="message">
          <p class="eyebrow">
            <span class="truncate">{{ siteName }}</span>
            <span class="slash">/</span>
            {{ active.category }}
          </p>
          <h1>
            {{ t(`home.${active.topic}.title`) }}
            <strong>{{ t(`home.${active.topic}.highlight`) }}</strong>
          </h1>
          <p class="description">{{ active.id === 'gemini' && subtitle ? subtitle : t(`home.${active.topic}.description`) }}</p>
        </div>
        <div class="actions">
          <router-link :to="active.to" class="primary">
            {{ active.action }}
            <Icon name="arrowRight" size="md" :stroke-width="2" />
          </router-link>
          <slot />
        </div>
      </div>

      <div class="controls">
        <button type="button" :aria-label="t('home.previous')" @click="step(-1)">
          <Icon name="chevronLeft" size="sm" />
        </button>
        <div class="choices">
          <button
            v-for="slide in slides"
            :key="slide.id"
            type="button"
            :aria-pressed="active.id === slide.id"
            :aria-label="slide.name + ' · ' + slide.label"
            :title="slide.name + ' · ' + slide.label"
            @click="character = slide.id"
          >
            <img :src="slide.art" :class="slide.id" alt="" draggable="false" fetchpriority="low" />
          </button>
        </div>
        <button type="button" :aria-label="t('home.next')" @click="step(1)">
          <Icon name="chevronRight" size="sm" />
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/icons/Icon.vue'
import gemini from '@/assets/home/gemini.webp'
import claude from '@/assets/home/claude.webp'
import gpt from '@/assets/home/gpt.webp'

const props = defineProps<{
  siteName: string
  subtitle?: string
  startPath: string
  startLabel: string
  showModelPlaza: boolean
}>()
const character = defineModel<string>({ required: true })
const { t } = useI18n()
const slides = computed(() => [
  {
    id: 'gemini', name: 'Gemini', art: gemini, topic: 'gateway', category: 'AI Gateway',
    label: t('home.gateway.label'), action: props.startLabel, to: props.startPath
  },
  {
    id: 'claude', name: 'Claude', art: claude,
    topic: props.showModelPlaza ? 'directory' : 'usage',
    category: props.showModelPlaza ? 'Model Directory' : 'Key Usage',
    label: props.showModelPlaza ? t('nav.modelPlaza') : t('home.usage.label'),
    action: props.showModelPlaza ? t('home.directory.action') : t('home.usage.action'),
    to: props.showModelPlaza ? '/model-plaza' : '/key-usage'
  },
  {
    id: 'gpt', name: 'GPT', art: gpt, topic: 'images', category: 'Batch Images',
    label: t('nav.batchImage'), action: t('home.images.action'), to: '/batch-image'
  }
])
const active = computed(() => slides.value.find(slide => slide.id === character.value) ?? slides.value[0])

function step(direction: number) {
  const items = slides.value
  const index = items.indexOf(active.value)
  character.value = items[(index + direction + items.length) % items.length].id
}

let touchStart: Touch | undefined
function onTouchEnd(event: TouchEvent) {
  const end = event.changedTouches[0]
  if (!touchStart || !end) return
  const dx = end.clientX - touchStart.clientX
  const dy = end.clientY - touchStart.clientY
  touchStart = undefined
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1)
}
</script>

<style scoped>
.hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: linear-gradient(105deg, var(--surface) 25%, var(--wash) 78%, var(--tint));
}

.stage, .stage::before {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.stage {
  z-index: -1;
  container-type: size;
  mask-image: linear-gradient(90deg, transparent calc(50% - var(--frame) * .09), black 53%);
}

.stage::before {
  content: '';
  background: radial-gradient(circle, #8d9dc666 .8px, transparent 1px) 0 0 / 17px 17px;
  mask-image: linear-gradient(90deg, transparent 36%, black 67%, transparent);
}

.orbit, .art {
  position: absolute;
  left: calc(50% + var(--frame) * .267);
  translate: -50% 0;
}

.orbit {
  top: 57%;
  width: calc(var(--frame) * .62);
  aspect-ratio: 1;
  translate: -50% -50%;
  border: 1px solid #b5c7e68c;
  border-radius: 50%;
}
.orbit::before, .orbit::after {
  content: '';
  position: absolute;
  inset: -6%;
  border-radius: inherit;
  border: 1px dashed #a1b6d67a;
}
.orbit::after { inset: 7%; border: 1px solid #b5c7e677; }

.art {
  top: 0;
  width: calc(var(--frame) * .7);
  min-width: 100cqh;
  height: 100%;
  max-width: none;
  object-fit: cover;
  object-position: top;
  mask-image: linear-gradient(90deg, transparent, black 14%, black 96%, transparent);
}

.hero-frame {
  display: flex;
  flex-direction: column;
  width: var(--frame);
  min-height: clamp(570px, 100svh - 194px, 840px);
  margin-inline: auto;
}
.intro {
  margin-block: auto;
  padding: clamp(48px, 5vw, 82px) 0 38px;
  width: 47%;
}
.eyebrow {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--accent);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: .16em;
  text-transform: uppercase;
  white-space: nowrap;
}
.eyebrow::before {
  content: '';
  width: 28px;
  height: 13px;
  flex: none;
  margin-left: 3px;
  transform: skewX(-25deg);
  background: repeating-linear-gradient(90deg, currentColor 0 6px, transparent 6px 10px);
}
.slash { color: #acbbd4; }
h1 {
  margin: 24px 0;
  font-size: max(45px, var(--frame) * .061);
  font-weight: 900;
  letter-spacing: -.04em;
  line-height: 1.2;
}
h1 strong { display: block; color: var(--accent); font-weight: inherit; }
h1 strong::after {
  content: '';
  display: inline-block;
  width: .14em;
  height: .14em;
  margin-left: .1em;
  background: currentColor;
}
.description {
  font-size: clamp(15px, 1.23vw, 19px);
  line-height: 1.9;
  color: var(--muted);
  white-space: pre-line;
  overflow-wrap: anywhere;
}
.actions, .primary, .actions > :slotted(*), .controls, .controls button, .choices {
  display: flex;
  align-items: center;
}
.actions { margin-top: 34px; gap: 15px; }
.primary, .actions > :slotted(*) {
  min-width: 154px;
  height: 52px;
  padding: 0 15px;
  gap: 10px;
  justify-content: center;
  border: 1px solid var(--edge);
  border-radius: 9px;
  background: var(--surface);
  font-weight: 600;
  white-space: nowrap;
}
.actions > :slotted(:hover), .controls button:hover { color: var(--accent); border-color: var(--accent); }
.primary { color: white; background: var(--solid); border-color: transparent; gap: 19px; }
.primary:hover { filter: brightness(.92); }

.controls { gap: 17px; padding-bottom: clamp(36px, 4vw, 70px); }
.controls button {
  flex: none;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid var(--edge);
  background: var(--surface);
}
.choices { gap: 12px; }
.choices button {
  position: relative;
  width: min(6vw, 100px);
  height: auto;
  aspect-ratio: 1.6;
  overflow: hidden;
  border-radius: 7px;
  background: var(--tint);
}
.choices img {
  position: absolute;
  top: 50%;
  width: 146%;
  max-width: none;
  translate: 2% -29%;
  filter: saturate(.55);
  opacity: .68;
}
.choices .claude { translate: 2% -24%; }
.choices .gpt { translate: -2% -25%; }
.choices [aria-pressed="true"] {
  border-color: transparent;
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.choices button:is(:hover, [aria-pressed="true"]) img { filter: none; opacity: 1; }
.choices button:focus-visible { outline-offset: 4px; }

@media (prefers-reduced-motion: no-preference) {
  .portrait-enter-active, .portrait-leave-active { transition: opacity .3s, transform .4s ease-out; }
  .portrait-enter-from { opacity: 0; transform: translateX(25px); }
  .portrait-leave-to { opacity: 0; transform: translateX(-25px); }
  .message { animation: reveal .32s ease-out; }
  .choices img, .controls button, .primary { transition: opacity .18s, filter .18s, border-color .18s; }
  @keyframes reveal { from { opacity: 0; transform: translateY(8px); } }
}

:lang(en) h1 { font-size: calc(var(--frame) * .054); }
@media (min-width: 1720px) {
  .art { mask-image: linear-gradient(90deg, transparent, black 14%, black 82%, transparent); }
}
@media (max-width: 1150px) {
  .hero-frame { min-height: clamp(560px, 53vw, 610px); }
  .controls { gap: 10px; }
  .choices { gap: 10px; }
  .choices button { width: min(7vw, 72px); }
  .intro { width: 49%; }
}
@media (max-width: 920px) {
  .hero-frame { min-height: 510px; }
  .stage { mask-image: linear-gradient(90deg, transparent 45%, black 54%); }
  .description { font-size: 14px; }
  .primary, .actions > :slotted(*) { min-width: 141px; height: 48px; font-size: 15px; }
  .primary { gap: 10px; }
}
@media (max-width: 720px) {
  .hero {
    --art-height: min(77vw, 390px);
    background: linear-gradient(var(--tint), var(--surface) var(--art-height));
  }
  .stage {
    height: var(--art-height);
    mask-image: linear-gradient(black 72%, transparent);
  }
  .stage::before { mask-image: none; }
  .orbit, .art { left: 50%; }
  .orbit { width: var(--frame); }
  .art { width: min(100vw, 540px); }
  .hero-frame { min-height: 0; padding-top: var(--art-height); }
  .intro { width: 100%; padding: 0; text-align: center; }
  .eyebrow { justify-content: center; font-size: 10px; gap: 9px; }
  .eyebrow::before { height: 10px; }
  h1 { margin: 14px 0; font-size: min(11vw, 54px); }
  :lang(en) h1 { font-size: min(10vw, 52px); }
  .description { font-size: clamp(12px, 3.52vw, 16px); }
  .actions { max-width: 350px; margin: 22px auto 0; gap: 12px; }
  .primary, .actions > :slotted(*) { flex: 1; min-width: 0; padding: 0; gap: 8px; }
  .controls { padding: 32px 0; justify-content: center; gap: 12px; }
  .choices button { width: min(17vw, 80px); }
}
@media (max-width: 540px) {
  .art { mask-image: none; }
}
@media (max-width: 370px) {
  .controls, .choices { gap: 7px; }
  .primary, .actions > :slotted(*) { font-size: 14px; }
}
</style>
