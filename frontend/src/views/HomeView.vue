<template>
  <!-- Custom Home Content: Full Page Mode -->
  <div v-if="hasHomeContent" class="min-h-screen">
    <!-- iframe mode -->
    <iframe
      v-if="isHomeContentUrl"
      :src="homeContent.trim()"
      class="h-screen w-full border-0"
      allowfullscreen
    ></iframe>
    <!-- HTML mode - SECURITY: homeContent is admin-only setting, XSS risk is acceptable -->
    <div v-else v-html="homeContent"></div>
  </div>

  <!-- Compact Home Page -->
  <div
    v-else-if="compactHomeEnabled"
    data-testid="compact-home"
    class="flex min-h-screen flex-col bg-gray-50 text-gray-900 dark:bg-dark-950 dark:text-white"
  >
    <header class="border-b border-gray-200 px-4 py-4 sm:px-6 dark:border-dark-800">
      <nav class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div class="flex min-w-0 flex-1 items-center gap-3">
          <img
            :src="siteLogo || '/logo.svg'"
            alt="Logo"
            class="h-9 w-9 shrink-0 rounded-lg object-contain"
          />
          <span class="min-w-0 truncate text-base font-semibold">{{ siteName }}</span>
        </div>
        <div class="flex max-w-full shrink-0 flex-wrap items-center justify-end gap-2">
          <LocaleSwitcher />
          <a
            v-if="docUrl"
            :href="docUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:text-dark-400 dark:hover:bg-dark-800"
            :title="t('home.viewDocs')"
          >
            <Icon name="book" size="md" />
          </a>
          <router-link
            v-if="showModelPlazaEntry"
            to="/model-plaza"
            class="flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-dark-400 dark:hover:bg-dark-800 dark:hover:text-white"
            :title="t('nav.modelPlaza')"
          >
            <Icon name="grid" size="md" />
            <span class="hidden sm:inline">{{ t('nav.modelPlaza') }}</span>
          </router-link>
          <button
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:text-dark-400 dark:hover:bg-dark-800"
            :title="isDark ? t('home.switchToLight') : t('home.switchToDark')"
            @click="toggleTheme"
          >
            <Icon v-if="isDark" name="sun" size="md" />
            <Icon v-else name="moon" size="md" />
          </button>
          <router-link
            :to="isAuthenticated ? dashboardPath : '/login'"
            class="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200"
          >
            {{ isAuthenticated ? t('home.dashboard') : t('home.login') }}
          </router-link>
        </div>
      </nav>
    </header>

    <main class="flex min-w-0 flex-1 items-center justify-center px-4 py-16 sm:px-6">
      <div class="min-w-0 max-w-2xl text-center">
        <img
          :src="siteLogo || '/logo.svg'"
          alt="Logo"
          class="mx-auto mb-6 h-20 w-20 rounded-2xl object-contain"
        />
        <h1 class="[overflow-wrap:anywhere] text-3xl font-bold md:text-4xl">{{ siteName }}</h1>
        <p class="mt-4 whitespace-pre-wrap [overflow-wrap:anywhere] text-base text-gray-600 dark:text-dark-300">{{ siteSubtitle }}</p>
        <router-link
          :to="isAuthenticated ? dashboardPath : '/login'"
          class="mt-8 inline-flex min-h-10 items-center justify-center rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-700"
        >
          {{ isAuthenticated ? t('home.goToDashboard') : t('home.login') }}
        </router-link>
      </div>
    </main>

    <footer class="min-w-0 border-t border-gray-200 px-4 py-5 text-center text-sm text-gray-500 [overflow-wrap:anywhere] sm:px-6 dark:border-dark-800 dark:text-dark-400">
      &copy; {{ currentYear }} {{ siteName }}
    </footer>
  </div>

  <!-- Default Home Page -->
  <div
    v-else
    class="landing"
    data-testid="default-home"
    :data-character="character"
    @keydown.esc="closeMenu"
  >
    <header ref="header">
      <div class="frame masthead">
        <router-link class="brand" to="/home" :title="siteName" @click="menuOpen = false">
          <img :src="siteLogo || '/logo.svg'" alt="" />
          <strong class="truncate">{{ siteName }}</strong>
        </router-link>
        <button
          ref="toggle"
          type="button"
          class="menu-toggle"
          :aria-label="t('common.toggleMenu')"
          aria-controls="home-nav"
          :aria-expanded="menuOpen"
          @click="menuOpen = !menuOpen"
        >
          <Icon :name="menuOpen ? 'x' : 'menu'" size="lg" />
        </button>
        <nav id="home-nav" :class="{ open: menuOpen }">
          <router-link to="/home" aria-current="page" @click="menuOpen = false">{{ t('home.index') }}</router-link>
          <router-link v-if="showModelPlazaEntry" to="/model-plaza">{{ t('nav.modelPlaza') }}</router-link>
          <router-link v-else to="/key-usage">{{ t('home.usage.label') }}</router-link>
          <router-link to="/batch-image">{{ t('nav.batchImage') }}</router-link>
          <a v-if="docUrl" :href="docUrl" target="_blank" rel="noopener noreferrer" @click="menuOpen = false">
            {{ t('home.guide') }}
          </a>
          <button v-else type="button" @click="openGuide('gateway')">{{ t('home.guide') }}</button>
          <button
            v-if="contactInfo"
            type="button"
            class="contact"
            :title="t('home.copyContact')"
            @click="copyContact(contactInfo)"
          >
            <Icon name="users" size="sm" />
            <span class="truncate">{{ contactInfo }}</span>
          </button>
          <div class="tools">
            <LocaleSwitcher />
            <button
              type="button"
              class="theme-switch"
              :title="isDark ? t('home.switchToLight') : t('home.switchToDark')"
              @click="toggleTheme"
            >
              <Icon :name="isDark ? 'sun' : 'moon'" size="md" />
            </button>
          </div>
        </nav>
        <router-link :to="isAuthenticated ? dashboardPath : '/login'" class="account">
          {{ isAuthenticated ? t('home.dashboard') : t('home.login') }}
          <Icon name="arrowRight" size="sm" class="-rotate-45" :stroke-width="2" />
        </router-link>
      </div>
    </header>

    <main>
      <HomeHero
        v-model="character"
        :site-name="siteName"
        :subtitle="customSubtitle"
        :start-path="startPath"
        :start-label="isAuthenticated ? t('home.goToDashboard') : t('home.getStarted')"
        :show-model-plaza="showModelPlazaEntry"
      >
        <a v-if="docUrl" :href="docUrl" target="_blank" rel="noopener noreferrer">
          <Icon name="book" size="md" /> {{ t('home.guide') }}
        </a>
        <button v-else type="button" @click="openGuide('gateway')">
          <Icon name="book" size="md" /> {{ t('home.guide') }}
        </button>
      </HomeHero>

      <div class="models">
        <router-link class="frame line-up" :to="showModelPlazaEntry ? '/model-plaza' : '/keys'">
          <span v-for="provider in providers" :key="provider.id" :class="provider.id">
            <PlatformIcon :platform="provider.id" />{{ provider.name }}
          </span>
          <span class="more">
            {{ showModelPlazaEntry ? t('home.allModels') : t('nav.apiKeys') }}
            <Icon name="arrowRight" size="sm" class="-rotate-45" />
          </span>
        </router-link>
      </div>

      <section class="frame access">
        <div class="endpoint">
          <h2>{{ t('home.endpoint') }} <span>BASE URL</span></h2>
          <button type="button" :title="t('home.copyEndpoint')" @click="copyEndpoint(endpoint)">
            <code>{{ endpoint }}</code>
            <Icon :name="copied ? 'check' : 'copy'" size="sm" />
            {{ copied ? t('common.copied') : t('common.copy') }}
          </button>
        </div>
        <div class="links">
          <a v-if="docUrl" :href="docUrl" target="_blank" rel="noopener noreferrer">
            {{ t('home.gateway.guide') }} <Icon name="arrowRight" size="sm" class="-rotate-45" />
          </a>
          <button v-else type="button" @click="openGuide('gateway')">
            {{ t('home.gateway.guide') }} <Icon name="arrowRight" size="sm" class="-rotate-45" />
          </button>
          <button type="button" @click="openGuide('images')">
            {{ t('home.images.guide') }} <Icon name="arrowRight" size="sm" class="-rotate-45" />
          </button>
          <router-link to="/key-usage">
            {{ t('home.usage.guide') }} <Icon name="arrowRight" size="sm" class="-rotate-45" />
          </router-link>
        </div>
      </section>
    </main>

    <footer class="frame">
      <small class="truncate">&copy; {{ currentYear }} {{ siteName }}</small>
      <button v-if="contactInfo" class="truncate" type="button" :title="t('home.copyContact')" @click="copyContact(contactInfo)">
        {{ contactInfo }}
      </button>
      <a :href="githubUrl" target="_blank" rel="noopener noreferrer">GitHub</a>
    </footer>

    <BaseDialog
      :show="!!guide"
      :title="guide ? t(`home.${guide}.guide`) : ''"
      close-on-click-outside
      @close="guide = null"
    >
      <ol v-if="guide" class="list-decimal space-y-4 pl-5 text-sm leading-relaxed">
        <li>{{ t(`home.${guide}.step1`) }}</li>
        <li>
          {{ t(`home.${guide}.step2`) }}
          <button
            v-if="guide === 'gateway'"
            type="button"
            class="mt-2 flex w-full items-center justify-between gap-2 rounded-lg bg-gray-100 p-3 text-left dark:bg-dark-700"
            :title="t('home.copyEndpoint')"
            @click="copyEndpoint(endpoint)"
          >
            <code class="break-all">{{ endpoint }}</code>
            <Icon :name="copied ? 'check' : 'copy'" size="sm" class="shrink-0" />
          </button>
        </li>
        <li>{{ t(`home.${guide}.step3`) }}</li>
      </ol>
      <template #footer>
        <router-link class="btn btn-primary" :to="guide === 'gateway' ? '/keys' : '/batch-image'">
          {{ guide === 'gateway' ? t('nav.apiKeys') : t('nav.batchImage') }}
          <Icon name="arrowRight" size="sm" />
        </router-link>
      </template>
    </BaseDialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onClickOutside } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { useAuthStore, useAppStore } from '@/stores'
import HomeHero from '@/components/home/HomeHero.vue'
import BaseDialog from '@/components/common/BaseDialog.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import { useClipboard } from '@/composables/useClipboard'
import LocaleSwitcher from '@/components/common/LocaleSwitcher.vue'
import Icon from '@/components/icons/Icon.vue'
import { sanitizeUrl } from '@/utils/url'
import { FeatureFlags, isFeatureFlagEnabled } from '@/utils/featureFlags'

const { t } = useI18n()

const authStore = useAuthStore()
const appStore = useAppStore()

// Site settings - directly from appStore (already initialized from injected config)
const siteName = computed(() => appStore.cachedPublicSettings?.site_name || appStore.siteName || 'Sub2API')
const siteLogo = computed(() => sanitizeUrl(appStore.cachedPublicSettings?.site_logo || appStore.siteLogo || '', { allowRelative: true, allowDataUrl: true }))
const siteSubtitle = computed(() => appStore.cachedPublicSettings?.site_subtitle || 'AI API Gateway Platform')
// The backend sends this default even when no custom subtitle has been set.
const customSubtitle = computed(() => {
  const subtitle = appStore.cachedPublicSettings?.site_subtitle?.trim()
  return subtitle === 'Subscription to API Conversion Platform' ? '' : subtitle
})
const docUrl = computed(() => sanitizeUrl(appStore.cachedPublicSettings?.doc_url || appStore.docUrl || ''))
const homeContent = computed(() => appStore.cachedPublicSettings?.home_content || '')
const hasHomeContent = computed(() => homeContent.value.trim().length > 0)
const compactHomeEnabled = computed(() => appStore.cachedPublicSettings?.compact_home_enabled === true)
const modelPlazaEnabled = computed(() => isFeatureFlagEnabled(FeatureFlags.modelPlaza))

// Check if homeContent is a URL (for iframe display)
const isHomeContentUrl = computed(() => {
  const content = homeContent.value.trim()
  return content.startsWith('http://') || content.startsWith('https://')
})

// Theme
const isDark = ref(document.documentElement.classList.contains('dark'))

// GitHub URL
const githubUrl = 'https://github.com/Wei-Shaw/sub2api'

// Auth state
const isAuthenticated = computed(() => authStore.isAuthenticated)
const modelPlazaRequiresAuth = computed(
  () => appStore.cachedPublicSettings?.model_plaza_require_auth === true,
)
const showModelPlazaEntry = computed(
  () => modelPlazaEnabled.value && (isAuthenticated.value || !modelPlazaRequiresAuth.value),
)
const isAdmin = computed(() => authStore.isAdmin)
const dashboardPath = computed(() => isAdmin.value ? '/admin/dashboard' : '/dashboard')

const character = ref('gemini')
const header = ref<HTMLElement>()
const toggle = ref<HTMLButtonElement>()
const menuOpen = ref(false)
const guide = ref<'gateway' | 'images' | null>(null)
const { copyToClipboard: copyEndpoint, copied } = useClipboard()
const { copyToClipboard: copyContact } = useClipboard()
const contactInfo = computed(() => (appStore.cachedPublicSettings?.contact_info || appStore.contactInfo || '').trim())
const endpoint = computed(() => {
  const configured = appStore.cachedPublicSettings?.api_base_url || appStore.apiBaseUrl
  const base = (configured?.trim() || window.location.origin).replace(/\/+$/, '')
  return base.endsWith('/v1') ? base : `${base}/v1`
})
const startPath = computed(() => {
  if (isAuthenticated.value) return dashboardPath.value
  return appStore.cachedPublicSettings?.registration_enabled ? '/register' : '/login'
})

const providers = [
  { id: 'openai', name: 'OpenAI' },
  { id: 'anthropic', name: 'Claude' },
  { id: 'deepseek', name: 'deepseek' },
  { id: 'gemini', name: 'Gemini' },
  { id: 'grok', name: 'Grok' }
] as const

function closeMenu() {
  if (!menuOpen.value) return
  menuOpen.value = false
  toggle.value?.focus()
}

onClickOutside(header, () => { menuOpen.value = false })

function openGuide(topic: 'gateway' | 'images') {
  closeMenu()
  guide.value = topic
}

// Current year for footer
const currentYear = computed(() => new Date().getFullYear())

// Toggle theme
function toggleTheme() {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)
  localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
}

// Initialize theme
function initTheme() {
  const savedTheme = localStorage.getItem('theme')
  if (
    savedTheme === 'dark' ||
    (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)
  ) {
    isDark.value = true
    document.documentElement.classList.add('dark')
  }
}

onMounted(() => {
  initTheme()

  // Check auth state
  authStore.checkAuth()

  // Ensure public settings are loaded (will use cache if already loaded from injected config)
  if (!appStore.publicSettingsLoaded) {
    appStore.fetchPublicSettings()
  }
})
</script>

<style scoped>
.landing {
  --frame: min(84vw, 1380px);
  --accent: #215be5;
  --solid: #215be5;
  --surface: #fff;
  --wash: #f7faff;
  --tint: #eff4fb;
  --ink: #101b30;
  --muted: #506078;
  --logos: #445166;
  --edge: #ccd6e6;
  --line: #dce5f1;
  min-height: 100dvh;
  font-family: Arial, "PingFang SC", "Microsoft YaHei", sans-serif;
  color: var(--ink);
  background: var(--surface);
}
.landing[data-character="claude"] { --solid: #b5441c; --accent: #b5441c; }
.landing[data-character="gpt"] { --solid: #d71d49; --accent: #d71d49; }
.dark .landing {
  --accent: #87b0ff;
  --surface: #0c1424;
  --wash: #121f36;
  --tint: #1d2c46;
  --ink: #f1f6ff;
  --muted: #b6c6de;
  --logos: #c3cfe1;
  --edge: #475875;
  --line: #293b55;
}
.dark .landing[data-character="claude"] { --accent: #ff9b74; }
.dark .landing[data-character="gpt"] { --accent: #ff89a4; }

.frame { width: var(--frame); margin-inline: auto; }
header { position: relative; z-index: 2; border-bottom: 1px solid var(--line); }
.masthead, .brand, nav, .account, .contact, .tools, .line-up, .line-up span,
.endpoint button, .links > *, footer {
  display: flex;
  align-items: center;
}
.masthead { height: 80px; gap: 18px; font-size: 15px; }
.brand { min-width: 0; max-width: 25%; gap: 9px; font-size: 24px; letter-spacing: -.035em; }
.brand img { width: 44px; height: 44px; object-fit: contain; flex: none; }
.brand strong { font-weight: 900; }
.menu-toggle { display: none; }
nav {
  flex: 1;
  min-width: min-content;
  gap: clamp(16px, 3vw, 56px);
  height: 100%;
  margin-left: clamp(12px, 5vw, 116px);
  white-space: nowrap;
}
nav > a, nav > button { flex-shrink: 0; }
nav [aria-current] {
  display: flex;
  position: relative;
  height: 100%;
  align-items: center;
  font-weight: 700;
  color: var(--accent);
}
nav [aria-current]::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 100%;
  height: 3px;
  background: currentColor;
}
nav > :is(a, button):hover, .theme-switch:hover, .menu-toggle:hover, footer :is(a, button):hover,
.links > :hover, .line-up:hover .more { color: var(--accent); }
.contact {
  flex: 1 1 0;
  width: 0;
  min-width: 0;
  gap: 7px;
  justify-content: flex-end;
  color: var(--muted);
  font-size: 14px;
}
.contact svg { flex-shrink: 0; }
.tools { gap: 6px; margin-left: auto; color: var(--muted); }
.contact + .tools { margin-left: -1vw; }
@media (min-width: 921px) and (max-width: 1250px) {
  nav { gap: 2vw; margin-left: 12px; }
  .brand { max-width: 20%; }
}
.theme-switch, .menu-toggle { padding: 7px; }
.account {
  gap: 10px;
  flex: none;
  padding: 10px 21px;
  border-radius: 8px;
  font-size: 14px;
  color: var(--surface);
  background: var(--ink);
}
.account:hover { background: var(--solid); color: white; }

.models { border-block: 1px solid var(--line); }
.line-up {
  justify-content: space-between;
  gap: 10px;
  min-height: 112px;
  color: var(--logos);
  font-size: clamp(20px, 1.8vw, 27px);
  font-weight: 600;
  letter-spacing: -.045em;
}
.line-up span { gap: .27em; white-space: nowrap; }
.line-up span:not(.more) svg { width: 1.22em; height: 1.22em; }
.anthropic { font-family: Georgia, serif; }
.deepseek, .gemini { font-weight: 400; }
.deepseek { font-size: 1.1em; }
.line-up .more {
  color: var(--ink);
  font-size: 14px;
  font-weight: 400;
  gap: 7px;
  letter-spacing: normal;
}
.access {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  align-items: center;
  gap: 10%;
  padding: 62px 0;
}
.endpoint h2 { font-size: 24px; font-weight: 700; }
.endpoint h2 span { margin-left: 10px; font-size: 12px; letter-spacing: .13em; color: var(--muted); }
.endpoint button {
  width: 100%;
  gap: 10px;
  padding: 18px;
  margin-top: 18px;
  border-radius: 9px;
  background: var(--wash);
  font-size: 14px;
  color: var(--accent);
  white-space: nowrap;
}
.endpoint button:hover { background: var(--tint); }
.endpoint code { margin-right: auto; color: var(--ink); text-align: left; overflow-wrap: anywhere; white-space: normal; }
.endpoint svg { flex: none; }
.links > * { width: 100%; justify-content: space-between; padding: 14px 0; font-size: 15px; }
.links > * + *, footer { border-top: 1px solid var(--line); }
footer { gap: 20px; padding: 22px 0; color: var(--muted); font-size: 13px; }
footer small { margin-right: auto; font-size: inherit; flex: none; max-width: 55%; }

@media (max-width: 1150px) {
  .landing { --frame: 90vw; }
  .masthead { height: 70px; gap: 12px; }
  .access { gap: 6%; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); }
}
@media (max-width: 920px) {
  .masthead { height: 64px; }
  .brand { max-width: 55%; font-size: 21px; }
  .brand img { width: 38px; height: 38px; }
  .account { margin-left: auto; padding: 8px 16px; }
  .menu-toggle { display: block; order: 1; }
  nav {
    display: none;
    position: absolute;
    inset: 100% 0 auto;
    padding: 10px 5vw 14px;
    margin: 0;
    height: auto;
    min-width: 0;
    max-height: calc(100dvh - 65px);
    overflow-y: auto;
    background: var(--surface);
    box-shadow: 0 14px 26px #101b3014;
  }
  nav.open { display: block; }
  nav > :is(a, button), .tools {
    display: flex;
    align-items: center;
    height: 49px;
    width: 100%;
    border-top: 1px solid var(--line);
  }
  nav [aria-current] { height: 49px; }
  nav [aria-current]::after { display: none; }
  .contact { width: 100%; justify-content: flex-start; }
  .tools :deep(.absolute) { bottom: 100%; margin-bottom: 4px; }
  .tools, .contact + .tools { justify-content: flex-end; margin: 0; }
  .line-up { min-height: 90px; font-size: 18px; }
}
@media (max-width: 720px) {
  .landing { --frame: min(89vw, 540px); }
  .line-up {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    justify-items: center;
    gap: 22px 6px;
    padding: 25px 0;
    font-size: min(4.1vw, 22px);
  }
  .line-up .more { font-size: min(3.4vw, 14px); gap: 3px; }
  .access { display: block; padding: 32px 0; }
  .endpoint h2 { font-size: 21px; }
  .endpoint button { padding: 14px 12px; font-size: 13px; gap: 6px; }
  .links { margin-top: 20px; }
  footer { gap: 12px; }
}
@media (max-width: 370px) {
  .masthead { gap: 6px; }
  .brand { gap: 6px; font-size: 18px; }
  .account { padding-inline: 12px; }
}
</style>
