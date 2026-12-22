import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'

import HomeView from '../HomeView.vue'

const { appStore, authStore, copyToClipboard } = vi.hoisted(() => ({
  copyToClipboard: vi.fn().mockResolvedValue(true),
  appStore: {
    cachedPublicSettings: {} as Record<string, unknown>,
    siteName: 'Fallback site',
    siteLogo: '',
    docUrl: '',
    publicSettingsLoaded: true,
    fetchPublicSettings: vi.fn(),
  },
  authStore: {
    isAuthenticated: false,
    isAdmin: false,
    user: null as { email?: string } | null,
    checkAuth: vi.fn(),
  },
}))

vi.mock('@/stores', () => ({
  useAppStore: () => appStore,
  useAuthStore: () => authStore,
}))

vi.mock('@/stores/app', () => ({
  useAppStore: () => appStore,
}))

vi.mock('@/composables/useClipboard', () => ({
  useClipboard: () => ({ copied: false, copyToClipboard }),
}))

vi.mock('vue-i18n', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-i18n')>()
  return {
    ...actual,
    useI18n: () => ({ t: (key: string) => key }),
  }
})

function mountHome(settings: Record<string, unknown> = {}) {
  appStore.cachedPublicSettings = {
    site_name: 'Test site',
    site_subtitle: 'Test subtitle',
    ...settings,
  }

  return mount(HomeView, {
    global: {
      stubs: {
        transition: true,
        RouterLink: RouterLinkStub,
        LocaleSwitcher: { template: '<div data-testid="locale-switcher" />' },
        Icon: { template: '<span data-testid="icon" />' },
      },
    },
  })
}

function compactDestination(wrapper: ReturnType<typeof mountHome>) {
  return wrapper.get('[data-testid="compact-home"]').findComponent(RouterLinkStub).props('to')
}

function primaryDestination(wrapper: ReturnType<typeof mountHome>) {
  return wrapper
    .findAllComponents(RouterLinkStub)
    .find((link) => link.classes('primary'))
    ?.props('to')
}

function modelPlazaDestination(wrapper: ReturnType<typeof mountHome>) {
  return wrapper
    .findAllComponents(RouterLinkStub)
    .find((link) => link.props('to') === '/model-plaza')
    ?.props('to')
}

describe('HomeView', () => {
  beforeEach(() => {
    authStore.isAuthenticated = false
    authStore.isAdmin = false
    authStore.user = null
    authStore.checkAuth.mockClear()
    appStore.fetchPublicSettings.mockClear()
    copyToClipboard.mockClear()
    localStorage.clear()
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false } as MediaQueryList)
  })

  it('renders custom HTML ahead of compact mode', () => {
    const wrapper = mountHome({
      compact_home_enabled: true,
      home_content: '<section id="custom-home">Custom home</section>',
    })

    expect(wrapper.get('#custom-home').text()).toBe('Custom home')
    expect(wrapper.find('[data-testid="compact-home"]').exists()).toBe(false)
  })

  it('renders custom URL content ahead of compact mode', () => {
    const wrapper = mountHome({
      compact_home_enabled: true,
      home_content: ' https://example.com/home ',
    })

    expect(wrapper.get('iframe').attributes('src')).toBe('https://example.com/home')
    expect(wrapper.find('[data-testid="compact-home"]').exists()).toBe(false)
  })

  it('treats whitespace-only custom content as empty and selects compact mode', () => {
    const wrapper = mountHome({ compact_home_enabled: true, home_content: ' \n\t ' })

    expect(wrapper.get('[data-testid="compact-home"]').text()).toContain('Test site')
  })

  it.each([undefined, false])('selects the default home when compact mode is %s', (enabled) => {
    const settings = enabled === undefined ? {} : { compact_home_enabled: enabled }
    const wrapper = mountHome(settings)

    expect(wrapper.find('[data-testid="compact-home"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="default-home"] .art').attributes('src')).toContain('gemini.webp')
  })

  it.each([
    { registration: true, authenticated: false, admin: false, path: '/register' },
    { registration: false, authenticated: false, admin: false, path: '/login' },
    { registration: true, authenticated: true, admin: false, path: '/dashboard' },
    { registration: true, authenticated: true, admin: true, path: '/admin/dashboard' },
  ])('links the Gemini action to $path', ({ registration, authenticated, admin, path }) => {
    authStore.isAuthenticated = authenticated
    authStore.isAdmin = admin

    expect(primaryDestination(mountHome({ registration_enabled: registration }))).toBe(path)
  })

  it('keeps the illustration and action in sync across buttons and keyboard navigation', async () => {
    const wrapper = mountHome({ model_plaza_enabled: false })
    const hero = wrapper.get('.hero')

    await hero.get('button[aria-label="home.next"]').trigger('click')
    expect(hero.get('.art').attributes('src')).toContain('claude.webp')
    expect(primaryDestination(wrapper)).toBe('/key-usage')

    await hero.trigger('keydown', { key: 'ArrowRight' })
    expect(hero.get('.art').attributes('src')).toContain('gpt.webp')
    expect(primaryDestination(wrapper)).toBe('/batch-image')

    await hero.get('button[aria-label="home.next"]').trigger('click')
    expect(hero.get('.art').attributes('src')).toContain('gemini.webp')
    await hero.trigger('keydown', { key: 'ArrowLeft' })
    expect(hero.get('.art').attributes('src')).toContain('gpt.webp')
  })

  it('opens the public model plaza when Claude is selected', async () => {
    const wrapper = mountHome({ model_plaza_enabled: true, model_plaza_require_auth: false })

    await wrapper.get('.choices button[aria-label^="Claude"]').trigger('click')
    expect(wrapper.get('.art').attributes('src')).toContain('claude.webp')
    expect(primaryDestination(wrapper)).toBe('/model-plaza')
  })

  it('shows and copies the configured API endpoint with a single version suffix', async () => {
    const wrapper = mountHome({ api_base_url: 'https://api.example.com/v1/' })
    const endpoint = wrapper.get('.endpoint code').text()

    expect(endpoint).toBe('https://api.example.com/v1')
    await wrapper.get('.endpoint button').trigger('click')
    expect(copyToClipboard).toHaveBeenCalledWith(endpoint)
  })

  it('uses the site subtitle and docs when configured', async () => {
    const wrapper = mountHome({ doc_url: 'https://docs.example.com/start' })

    expect(wrapper.get('.description').text()).toBe('Test subtitle')
    expect(wrapper.get('.actions a:not(.primary)').attributes('href')).toBe('https://docs.example.com/start')
    await wrapper.get('.choices button[aria-label^="Claude"]').trigger('click')
    expect(wrapper.get('.description').text()).toBe('home.usage.description')
  })

  it('uses the local guide and the current origin without a valid docs URL or API override', async () => {
    const wrapper = mountHome({
      doc_url: 'javascript:void(0)',
      site_subtitle: 'Subscription to API Conversion Platform',
    })

    expect(wrapper.get('.description').text()).toBe('home.gateway.description')
    expect(wrapper.get('.endpoint code').text()).toBe(`${window.location.origin}/v1`)
    await wrapper.get('.actions button').trigger('click')
    expect(document.querySelector('[role="dialog"] h3')?.textContent).toBe('home.gateway.guide')
    wrapper.unmount()
  })

  it('links unauthenticated visitors to login', () => {
    expect(compactDestination(mountHome({ compact_home_enabled: true }))).toBe('/login')
  })

  it('links authenticated users to their dashboard', () => {
    authStore.isAuthenticated = true

    expect(compactDestination(mountHome({ compact_home_enabled: true }))).toBe('/dashboard')
  })

  it('links administrators to the admin dashboard', () => {
    authStore.isAuthenticated = true
    authStore.isAdmin = true

    const wrapper = mountHome({ compact_home_enabled: true })
    expect(compactDestination(wrapper)).toBe('/admin/dashboard')
    expect(authStore.checkAuth).toHaveBeenCalledOnce()
    expect(appStore.fetchPublicSettings).not.toHaveBeenCalled()
  })

  it('shows the model plaza link to anonymous visitors when public access is enabled', () => {
    const wrapper = mountHome({
      compact_home_enabled: true,
      model_plaza_enabled: true,
      model_plaza_require_auth: false,
    })

    expect(modelPlazaDestination(wrapper)).toBe('/model-plaza')
  })

  it('hides the model plaza link from anonymous visitors when sign-in is required', () => {
    const wrapper = mountHome({
      compact_home_enabled: true,
      model_plaza_enabled: true,
      model_plaza_require_auth: true,
    })

    expect(modelPlazaDestination(wrapper)).toBeUndefined()
  })

  it('shows the model plaza link to authenticated visitors when sign-in is required', () => {
    authStore.isAuthenticated = true

    const wrapper = mountHome({
      compact_home_enabled: true,
      model_plaza_enabled: true,
      model_plaza_require_auth: true,
    })

    expect(modelPlazaDestination(wrapper)).toBe('/model-plaza')
  })

  it('shows the model plaza link in the default home header', () => {
    const wrapper = mountHome({
      model_plaza_enabled: true,
      model_plaza_require_auth: false,
    })

    expect(modelPlazaDestination(wrapper)).toBe('/model-plaza')
  })

  it('hides the model plaza link when the feature is disabled', () => {
    const wrapper = mountHome({
      compact_home_enabled: true,
      model_plaza_enabled: false,
      model_plaza_require_auth: false,
    })

    expect(modelPlazaDestination(wrapper)).toBeUndefined()
  })
})
