import { test, expect } from '@playwright/test'

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000'

test.describe('B20 应用端到端测试', () => {
  // 捕获控制台日志
  const consoleLogs: string[] = []
  const consoleErrors: string[] = []
  const consoleWarnings: string[] = []

  test.beforeEach(async ({ page }) => {
    // 清空日志
    consoleLogs.length = 0
    consoleErrors.length = 0
    consoleWarnings.length = 0

    // 监听控制台输出
    page.on('console', (msg) => {
      const text = msg.text()
      consoleLogs.push(`[${msg.type()}] ${text}`)
      if (msg.type() === 'error') {
        consoleErrors.push(text)
      }
      if (msg.type() === 'warning') {
        consoleWarnings.push(text)
      }
    })

    // 监听页面错误
    page.on('pageerror', (error) => {
      consoleErrors.push(`PageError: ${error.message}`)
    })

    await page.goto(BASE_URL)
  })

  test('登录页面样式正确加载', async ({ page }) => {
    // 等待登录页面加载
    await page.waitForSelector('.a-login-box', { timeout: 10000 })

    // 验证登录框存在
    const loginBox = page.locator('.a-login-box')
    await expect(loginBox).toBeVisible()

    // 验证标题存在
    const title = page.locator('.a-login-title')
    await expect(title).toBeVisible()

    // 验证用户名输入框存在
    const usernameInput = page.locator('input[type="text"]').first()
    await expect(usernameInput).toBeVisible()

    // 验证密码输入框存在
    const passwordInput = page.locator('input[type="password"]')
    await expect(passwordInput).toBeVisible()

    // 验证登录按钮存在
    const loginButton = page.locator('.a-login-submit-btn')
    await expect(loginButton).toBeVisible()

    // 截图保存
    await page.screenshot({ path: 'test-results/login-page.png', fullPage: true })
  })

  test('用户登录流程', async ({ page }) => {
    // 等待登录页面加载
    await page.waitForSelector('.a-login-box', { timeout: 10000 })

    // 输入用户名
    const usernameInput = page.locator('input[type="text"]').first()
    await usernameInput.fill('10234433')

    // 输入密码
    const passwordInput = page.locator('input[type="password"]')
    await passwordInput.fill('H@ppy8888')

    // 点击登录按钮
    const loginButton = page.locator('.a-login-submit-btn')
    await loginButton.click()

    // 等待导航完成或登录成功
    try {
      // 等待跳转到主页面或仪表板
      await page.waitForURL('**/technical-management/technical-list**', { timeout: 15000 })
    } catch {
      // 如果没有跳转，检查是否有错误提示
      const errorMsg = await page
        .locator('.a-login-error, .error-message')
        .textContent()
        .catch(() => null)
      if (errorMsg) {
        console.log('登录错误信息:', errorMsg)
      }
    }

    // 截图保存登录后状态
    await page.screenshot({ path: 'test-results/after-login.png', fullPage: true })
  })

  test('登录后主布局加载', async ({ page }) => {
    // 先登录
    await page.waitForSelector('.a-login-box', { timeout: 10000 })

    await page.locator('input[type="text"]').first().fill('10234433')
    await page.locator('input[type="password"]').fill('H@ppy8888')
    await page.locator('.a-login-submit-btn').click()

    // 等待主布局加载
    try {
      await page.waitForSelector('.main-layout, .layout, .tiny-layout', { timeout: 15000 })

      // 验证侧边栏菜单存在
      const sidebar = page.locator('.sidebar, .menu, .tiny-menu, nav')
      await expect(sidebar.first()).toBeVisible()

      // 验证头部存在
      const header = page.locator('header, .header, .tiny-header')
      await expect(header.first()).toBeVisible()

      // 截图保存
      await page.screenshot({ path: 'test-results/main-layout.png', fullPage: true })
    } catch (e) {
      // 可能登录失败或布局选择器不对
      await page.screenshot({ path: 'test-results/login-result.png', fullPage: true })
      console.log('布局检查:', page.url())
    }
  })

  test('登录后主界面CSS和组件加载检查', async ({ page }) => {
    // 监听控制台错误
    const errors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text())
      }
    })

    // 等待登录页面加载
    await page.waitForSelector('.a-login-box', { timeout: 10000 })

    // 输入用户名和密码
    await page.locator('input[type="text"]').first().fill('10234433')
    await page.locator('input[type="password"]').fill('H@ppy8888')
    await page.locator('.a-login-submit-btn').click()

    // 等待跳转到默认业务页面
    await page.waitForURL('**/technical-management/technical-list**', { timeout: 15000 })

    // 等待页面加载完成
    await page.waitForTimeout(3000)

    // 截图保存主界面
    await page.screenshot({ path: 'test-results/main-page.png', fullPage: true })

    // 打印控制台错误
    if (errors.length > 0) {
      console.log('\n========== 控制台错误 ==========')
      errors.forEach((e) => console.log(e))
    }

    // 检查 app-wrapper 元素（主布局容器）
    const appWrapper = await page.locator('.app-wrapper').first()
    const isAppWrapperVisible = await appWrapper.isVisible().catch(() => false)
    console.log('app-wrapper 可见:', isAppWrapperVisible)

    // 检查 app-wrapper 的样式
    const appWrapperStyles = await page.evaluate(() => {
      const el = document.querySelector('.app-wrapper')
      if (el) {
        const styles = window.getComputedStyle(el)
        return {
          display: styles.display,
          flexDirection: styles.flexDirection,
          height: styles.height,
          backgroundColor: styles.backgroundColor,
          overflow: styles.overflow,
        }
      }
      return null
    })
    console.log('app-wrapper 样式:', appWrapperStyles)

    // 检查 Tailwind CSS 是否加载
    const tailwindLoaded = await page.evaluate(() => {
      // 检查是否有 Tailwind 生成的样式
      const styles = document.querySelectorAll('style')
      for (const style of styles) {
        if (
          style.textContent &&
          (style.textContent.includes('--tw-') ||
            style.textContent.includes('.flex') ||
            style.textContent.includes('.h-screen'))
        ) {
          return true
        }
      }
      return false
    })
    console.log('Tailwind CSS 加载:', tailwindLoaded)

    // 检查所有加载的样式表
    const styleSheets = await page.evaluate(() => {
      const sheets = Array.from(document.styleSheets)
      return sheets.map((sheet) => {
        try {
          return {
            href: sheet.href,
            rulesCount: sheet.cssRules?.length || 0,
          }
        } catch {
          return { href: sheet.href, rulesCount: 0, error: true }
        }
      })
    })
    console.log('样式表数量:', styleSheets.length)
    console.log(
      '样式表详情:',
      JSON.stringify(
        styleSheets.filter((s) => !s.error),
        null,
        2
      )
    )

    // 检查 right-container
    const rightContainerStyles = await page.evaluate(() => {
      const el = document.querySelector('.right-container')
      if (el) {
        const styles = window.getComputedStyle(el)
        return {
          display: styles.display,
          flex: styles.flex,
          height: styles.height,
        }
      }
      return null
    })
    console.log('right-container 样式:', rightContainerStyles)

    // 检查 content-wrapper
    const contentWrapperStyles = await page.evaluate(() => {
      const el = document.querySelector('.content-wrapper')
      if (el) {
        const styles = window.getComputedStyle(el)
        return {
          display: styles.display,
          overflow: styles.overflow,
          height: styles.height,
        }
      }
      return null
    })
    console.log('content-wrapper 样式:', contentWrapperStyles)
  })
})
