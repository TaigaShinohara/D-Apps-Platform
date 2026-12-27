import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { appDetails, apps } from '../../src/lib/catalog';
import {
  projects as showcasedProjects,
  projectStatus,
  skills as showcasedSkills,
} from '../../src/data/showcase';
import {
  readDirectDownloads,
  readRevocations,
} from '../../src/lib/catalog-data.mjs';
import { scriptIntegrity, securityHeaders } from '../../src/lib/security.mjs';
const oneclipAvailable = readDirectDownloads().some(
  ({ app }: { app: string }) => app === 'oneclip',
);
const canonicalOrigin = 'https://dobulab.com';

for (const lang of ['ja', 'en']) {
  test(`${lang}: discover, switch language, verify download and privacy`, async ({
    page,
    context,
    request,
  }) => {
    test.skip(!oneclipAvailable, 'OneClip distribution is currently stopped');
    const external: string[] = [];
    const errors: string[] = [];
    page.on('request', (req) => {
      if (!req.url().startsWith('http://127.0.0.1:4321/'))
        external.push(req.url());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(`/${lang}/`);
    await expect(page.locator('h1')).toBeVisible();
    await page.locator('.header-links a[href$="/apps/"]').click();
    await expect(page.locator('[data-app-card]')).toHaveCount(apps.length);
    await expect(page.locator('[data-filters]')).toBeVisible();
    await expect(page.locator('select[data-category]')).toHaveCount(
      apps.length >= 6 ? 1 : 0,
    );
    await page
      .getByRole('heading', { name: 'OneClip', exact: true })
      .getByRole('link')
      .click();
    await expect(page).toHaveURL(new RegExp(`/${lang}/apps/oneclip/`));
    await page.locator('.app-hero a[href="#get-app"]').click();
    await expect(page).toHaveURL(/#get-app$/);
    await expect(page.locator('#get-app a[download]')).toBeVisible();
    const other = lang === 'ja' ? 'en' : 'ja';
    await page.locator(`.language-switch a[lang="${other}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/${other}/apps/oneclip/`));
    const download = page.locator('a[download]');
    const href = await download.getAttribute('href');
    expect(href).toBe('/downloads/oneclip/1.0.1/OneClip-1.0.1.zip');
    const response = await request.get(href!);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-disposition']).toContain('attachment');
    expect(
      createHash('sha256')
        .update(await response.body())
        .digest('hex'),
    ).toBe('231818840a6e122cc5eb7a2743cf236a1608a62472a6df6140f167e4114e29ed');
    expect(await context.cookies()).toEqual([]);
    expect(
      await page.evaluate(() => ({
        local: localStorage.length,
        session: sessionStorage.length,
      })),
    ).toEqual({ local: 0, session: 0 });
    expect(external).toEqual([]);
    expect(errors).toEqual([]);
  });
  test(`${lang}: accessible structure and layout at narrow widths and enlarged text`, async ({
    page,
    context,
    browserName,
  }) => {
    test.setTimeout(120_000);
    const external: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).origin !== 'http://127.0.0.1:4321')
        external.push(request.url());
    });
    for (const path of [
      `/${lang}/`,
      `/${lang}/apps/`,
      `/${lang}/projects/`,
      `/${lang}/skills/`,
      ...appDetails.map((app) => `/${lang}/apps/${app.id}/`),
      ...[
        'aimeter',
        'imagecrate',
        'mori',
        'kagecam',
        'face-mbti',
        'open-screenshot-generator',
        'omamori-pet',
        'storegate',
      ].map((id) => `/${lang}/projects/${id}/`),
      ...['minimal-information-design-skill', 'skills-updater'].map(
        (id) => `/${lang}/skills/${id}/`,
      ),
      ...['about', 'privacy', 'safety', 'license', 'support'].map(
        (slug) => `/${lang}/${slug}/`,
      ),
    ]) {
      const response = await page.goto(path);
      expect(response!.status(), path).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `${canonicalOrigin}${path}`,
      );
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
        'content',
        `${canonicalOrigin}${path}`,
      );
      for (const alternate of ['ja', 'en', 'x-default']) {
        const locale = alternate === 'x-default' ? 'ja' : alternate;
        await expect(
          page.locator(`link[rel="alternate"][hreflang="${alternate}"]`),
        ).toHaveAttribute(
          'href',
          `${canonicalOrigin}${path.replace(`/${lang}/`, `/${locale}/`)}`,
        );
      }
      const other = lang === 'ja' ? 'en' : 'ja';
      await expect(
        page.locator(`.language-switch a[lang="${other}"]`),
      ).toHaveAttribute('href', path.replace(`/${lang}/`, `/${other}/`));
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(result.violations, path).toEqual([]);
      await page.keyboard.press(
        browserName === 'webkit' && process.platform === 'darwin'
          ? 'Alt+Tab'
          : 'Tab',
      );
      await expect(page.locator('.skip-link')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.locator('#content')).toBeFocused();
      await page.setViewportSize({ width: 320, height: 720 });
      // Test actual text reflow, including the site's longest legal paragraphs.
      for (const enlarged of [false, true]) {
        if (enlarged)
          await page.evaluate(() => {
            document.documentElement.style.fontSize = '32px';
            document.documentElement.style.fontFamily = 'Verdana, sans-serif';
          });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
          path,
        ).toBe(true);
      }
      await expect(page.locator('h1')).toBeVisible();
      await expect(
        page.locator(`.language-switch a[lang="${other}"]`),
      ).toBeVisible();
      expect(
        await page.evaluate(() => ({
          local: localStorage.length,
          session: sessionStorage.length,
        })),
        path,
      ).toEqual({ local: 0, session: 0 });
    }
    expect(await context.cookies()).toEqual([]);
    expect(external).toEqual([]);
  });
}
test('file verification disclosure works from the keyboard', async ({
  page,
}) => {
  test.skip(!oneclipAvailable, 'OneClip distribution is currently stopped');
  await page.goto('/ja/apps/oneclip/');
  const summary = page.locator('summary');
  await summary.focus();
  await summary.press('Enter');
  await expect(page.locator('details')).toHaveAttribute('open', '');
  await expect(page.locator('.hash')).toHaveText(
    '231818840a6e122cc5eb7a2743cf236a1608a62472a6df6140f167e4114e29ed',
  );
  await summary.press('Space');
  await expect(page.locator('details')).not.toHaveAttribute('open', '');
});
test('404 offers both language homes without tracking', async ({ page }) => {
  const response = await page.goto('/missing-page');
  expect(response!.status()).toBe(404);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex',
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('link', { name: 'English home', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/$/);
});
test('critical navigation and download work without JavaScript', async ({
  browser,
}) => {
  test.skip(!oneclipAvailable, 'OneClip distribution is currently stopped');
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4321/ja/apps/');
  await page
    .getByRole('heading', { name: 'OneClip', exact: true })
    .getByRole('link')
    .click();
  await expect(page.locator('a[download]')).toBeVisible();
  await page.locator('.language-switch a[lang="en"]').click();
  await expect(page).toHaveURL(/\/en\/apps\/oneclip\//);
  await context.close();
});
test('published external apps can be reached in both languages without JavaScript', async ({
  browser,
  request,
}) => {
  test.setTimeout(90000);
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 720 },
  });
  const page = await context.newPage();
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const listings = [
    {
      id: 'profilemaker',
      name: 'ProfileMaker -deedee-',
      url: 'https://apps.apple.com/jp/app/profilemaker-deedee/id6748630920',
      ja: 'iPhone · App Storeで見る',
      en: 'iPhone · View on App Store',
    },
    {
      id: 'yoriai',
      name: 'yoriAI',
      url: 'https://apps.apple.com/jp/app/yoriai/id6758237138',
      ja: 'iPhone · App Storeで見る',
      en: 'iPhone · View on App Store',
    },
    {
      id: 'personal-color-check',
      name: 'Personal Color Check',
      url: 'https://taigashinohara.github.io/personal-color-check/',
      ja: 'ブラウザで使う',
      en: 'Open in browser',
    },
    {
      id: 'charmshelf',
      name: 'CharmShelf',
      url: 'https://apps.apple.com/jp/app/charmshelf/id6838170285',
      ja: 'iPhone / iPad · App Storeで見る',
      en: 'iPhone / iPad · View on App Store',
    },
    {
      id: 'charmshelf',
      name: 'CharmShelf',
      url: 'https://github.com/TaigaShinohara/CharmShelf/releases/tag/v1.0.12-oss.2',
      ja: 'Android · GitHubでプレビュー版を見る',
      en: 'Android · View preview on GitHub',
    },
  ];
  for (const listing of listings) {
    await page.goto('http://127.0.0.1:4321/ja/apps/');
    const card = page.locator('[data-app-card]').filter({
      has: page.getByRole('heading', { name: listing.name, exact: true }),
    });
    if (listing.id === 'charmshelf')
      await expect(card).toContainText('プレビュー版');
    await card.getByRole('link', { name: listing.name, exact: true }).click();
    for (const lang of ['ja', 'en'] as const) {
      await expect(page).toHaveURL(
        `http://127.0.0.1:4321/${lang}/apps/${listing.id}/`,
      );
      expect(sitemap).toContain(
        `${canonicalOrigin}/${lang}/apps/${listing.id}/`,
      );
      const link = page.getByRole('link', { name: listing[lang], exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', listing.url);
      expect(await link.getAttribute('download')).toBeNull();
      if (listing.id === 'profilemaker') {
        await expect(
          page.locator('.download-panel .external-link'),
        ).toHaveCount(0);
      }
      await link.focus();
      await expect(link).toBeFocused();
      if (lang === 'ja')
        await page.locator('.language-switch a[lang="en"]').click();
    }
  }
  await context.close();
});
test('the homepage links separate projects and skills directories without JS', async ({
  browser,
  request,
}) => {
  test.setTimeout(90000);
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 720 },
  });
  const page = await context.newPage();
  const github = 'https://github.com/TaigaShinohara/';
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const lang of ['ja', 'en'] as const) {
    await page.goto(`http://127.0.0.1:4321/${lang}/`);
    await expect(page.locator('#projects article')).toHaveCount(3);
    await page.locator('#projects .text-link').click();
    const projects = page.locator('#projects');
    await expect(projects.locator('a[download]')).toHaveCount(0);
    const projectImages = await projects
      .locator('.catalog-card-visual img')
      .evaluateAll((images) =>
        images.map((img) => ({
          src: img.getAttribute('src'),
          alt: img.getAttribute('alt'),
        })),
      );
    expect(projectImages).toHaveLength(showcasedProjects.length);
    const skills = page.locator('#skills');
    await expect(projects.getByRole('heading', { level: 3 })).toHaveText([
      ...showcasedProjects.map((project) => project.name),
    ]);
    for (const project of showcasedProjects) {
      const route = `/${lang}/projects/${project.id}/`;
      await expect(
        projects.getByRole('link', { name: project.name, exact: true }),
      ).toHaveAttribute('href', route);
      expect(sitemap).toContain(canonicalOrigin + route);
    }
    await expect(
      projects.getByRole('article').filter({
        has: page.getByRole('heading', { name: 'Deeple', exact: true }),
      }),
    ).toContainText(lang === 'ja' ? '提供終了' : 'Discontinued');
    for (const repo of [
      'AIMeter-public',
      'ImageCrate-public',
      'VideoHarbor-public',
      'Scriptlet',
      'kikkake',
      'face-mbti',
      'hyper-capslock',
      'otona-level-100',
      'migakeru',
      'mochimori',
      'uroboe',
      'StoreGate',
      'tiger-screen-shot',
      'omamori_pet',
      'kagecam',
      'tenki-no-kotae',
      'wasmdroid',
      'termux-baby',
      'idea-horihori',
      'qr-ikkiyomi',
      'pdf-no-kotae',
      'pixel-watch-connect',
      'yotei-no-kotae',
      'yorunoichimai',
    ]) {
      await expect(
        projects.locator(`a[href="${github}${repo}"]`),
      ).toBeVisible();
    }
    await page
      .locator('.header-links')
      .getByRole('link', {
        name: lang === 'ja' ? 'スキル' : 'Skills',
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(`http://127.0.0.1:4321/${lang}/skills/`);
    await expect(skills.getByRole('heading', { level: 3 })).toHaveText([
      'Concept-driven UX',
      'Mobile Onboarding',
      'Store Submission Skills',
      'Easy i18n',
      'Simple Glass',
      'Minimal Information Design',
      'Material Design 3 UI',
      'Skills Updater',
      'Yohaku UI Design',
      'Pleasant Motion',
      'Agent-Friendly App Design',
      'Flowing Light Design',
      'Android New App Setup',
      'External Reason Motivation Review',
    ]);
    for (const skill of showcasedSkills) {
      const route = `/${lang}/skills/${skill.repository}/`;
      await expect(
        skills.getByRole('link', { name: skill.name, exact: true }),
      ).toHaveAttribute('href', route);
      expect(sitemap).toContain(canonicalOrigin + route);
      const detail = await request.get(route);
      expect(detail.ok(), route).toBe(true);
      expect(await detail.text()).toContain(
        github + (skill.githubRepository ?? skill.repository),
      );
    }
    const icons = page.locator('.catalog-card-visual img');
    await expect(icons).toHaveCount(showcasedSkills.length);
    const updaterCard = skills.locator('[data-brand="skills-updater"]');
    const updaterIcon = updaterCard.locator('img');
    await expect(updaterIcon).toHaveAttribute(
      'src',
      /^\/_astro\/skills-updater\..*\.webp$/,
    );
    await expect(updaterIcon).toHaveAttribute('srcset', /\b512w\b/);
    const updaterIconSrc = await updaterIcon.getAttribute('src');
    const iconSources = await icons.evaluateAll((images) =>
      images.map((img) => ({
        src: img.getAttribute('src'),
        alt: img.getAttribute('alt'),
      })),
    );
    iconSources.push(...projectImages);
    expect(new Set(iconSources.map(({ src }) => src)).size).toBe(
      iconSources.length,
    );
    await Promise.all(
      iconSources.map(async ({ src, alt }) => {
        expect(alt).toBe('');
        expect(src).toMatch(/^\/(?:_astro|media)\//);
        const response = await request.get(src!);
        expect(response.ok(), src!).toBe(true);
        expect(response.headers()['content-type']).toMatch(/^image\//);
      }),
    );
    const updaterSource = updaterCard.locator(
      `a[href="${github}skills-updater"]`,
    );
    await expect(updaterSource).toBeVisible();
    await expect(updaterSource).toContainText('↗');
    const updaterLink = updaterCard.getByRole('link', {
      name: 'Skills Updater',
      exact: true,
    });
    expect(
      await updaterLink.evaluate(
        (link) => getComputedStyle(link, '::after').content,
      ),
    ).toContain('→');
    await page.setViewportSize({ width: 1280, height: 900 });
    const updaterLinkGap = await updaterCard.evaluate((card) => {
      const summary = card.querySelector('.card-summary')!;
      const source = card.querySelector('.catalog-source')!;
      return (
        source.getBoundingClientRect().top -
        summary.getBoundingClientRect().bottom
      );
    });
    expect(updaterLinkGap).toBeLessThan(32);
    await page.setViewportSize({ width: 320, height: 720 });
    await expect(
      page.locator('#projects a[download], #skills a[download]'),
    ).toHaveCount(0);
    await page.locator('.header-links a[href$="/projects/"]').click();
    await projects
      .getByRole('link', { name: 'ImageCrate', exact: true })
      .click();
    await expect(page).toHaveURL(
      `http://127.0.0.1:4321/${lang}/projects/imagecrate/`,
    );
    const visual = page.locator('.app-hero-media img');
    await expect(visual).toBeVisible();
    await expect(visual).toHaveAttribute('alt', /ImageCrate/);
    await expect
      .poll(() => visual.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await expect(page.locator('.download-panel .button')).toHaveAttribute(
      'href',
      github + 'ImageCrate-public',
    );
    await page.goto(`http://127.0.0.1:4321/${lang}/skills/skills-updater/`);
    const updaterVisual = page.locator('.app-hero-media img');
    await expect(updaterVisual).toHaveAttribute('src', updaterIconSrc!);
    await expect(updaterVisual).toHaveAttribute('srcset', /\b512w\b/);
    await expect
      .poll(() =>
        updaterVisual.evaluate((img: HTMLImageElement) => img.naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  await context.close();
});
test('skip link, CSP, 404 and write rejection', async ({
  page,
  request,
  browserName,
}) => {
  const response = await page.goto('/ja/');
  expect(response!.headers()['content-security-policy']).toContain(
    "connect-src 'none'",
  );
  // WebKit on macOS follows Safari's default: Option-Tab includes links.
  await page.keyboard.press(
    browserName === 'webkit' && process.platform === 'darwin'
      ? 'Alt+Tab'
      : 'Tab',
  );
  await expect(page.locator('.skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#content')).toBeFocused();
  expect((await request.get('/not-a-page')).status()).toBe(404);
  expect((await request.post('/ja/', { data: 'not-accepted' })).status()).toBe(
    405,
  );
});
test('filter behavior supports six apps without network or persistence', async ({
  page,
}) => {
  await page.goto('/ja/');
  // The production script is tested against an isolated six-card fixture.
  await page.route('http://127.0.0.1:4321/filter-fixture', async (route) => {
    const html = `<html lang="en"><meta charset="utf-8"><title>Filter fixture</title><div data-filters hidden><label>Category<select data-category data-key="category"><option value="">All</option><option value="utilities">Utilities</option></select></label><label>Platform<select data-platform data-key="platforms"><option value="">All</option><option value="macOS">macOS</option></select></label></div>${Array.from({ length: 6 }, (_, i) => `<article data-entry data-app-card data-category="${i < 3 ? 'utilities' : 'creative'}" data-platforms="${i % 2 ? 'Windows' : 'macOS'}">App ${i}</article>`).join('')}<p data-result-status role="status"></p><script src="/scripts/filter.js" integrity="${scriptIntegrity}" defer></script></html>`;
    await route.fulfill({
      contentType: 'text/html',
      headers: securityHeaders,
      body: html,
    });
  });
  await page.goto('/filter-fixture');
  await page
    .getByRole('combobox', { name: 'Category' })
    .selectOption('utilities');
  await expect(page.locator('[data-app-card]:visible')).toHaveCount(3);
  await page.getByRole('combobox', { name: 'Platform' }).selectOption('macOS');
  await expect(page.locator('[data-app-card]:visible')).toHaveCount(2);
  await expect(page.getByRole('status')).toHaveText('2 apps');
});
test('revoked URLs cannot be downloaded or linked from public app pages', async ({
  page,
  request,
}) => {
  const revoked = readRevocations();
  for (const path of revoked) {
    expect((await request.get(path)).status()).toBe(404);
    expect((await request.head(path)).status()).toBe(404);
    expect(
      (await request.get(path, { headers: { Range: 'bytes=0-15' } })).status(),
    ).toBe(404);
  }
  for (const lang of ['ja', 'en'])
    for (const path of [
      `/${lang}/`,
      `/${lang}/apps/`,
      `/${lang}/projects/`,
      `/${lang}/skills/`,
      ...appDetails.map((app) => `/${lang}/apps/${app.id}/`),
    ]) {
      await page.goto(path);
      const stopped = appDetails.find(
        (app) =>
          path === `/${lang}/apps/${app.id}/` && !app.distributions.length,
      );
      if (stopped) {
        await expect(page.locator('[data-stopped]')).toBeVisible();
        await expect(
          page.locator('.steps,#get-app,a[download],.app-hero-get'),
        ).toHaveCount(0);
      }
      const targets = await page
        .locator('a[download]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      expect(targets.some((target) => revoked.includes(target))).toBe(false);
    }
});
test('shared header keeps its designed colors on project detail pages', async ({
  page,
}) => {
  // CSS の読み込み順で @layer の優先順位が逆転し、プロジェクト詳細だけ
  // ヘッダーがリンク色（青）になった事故（2026-12-12 監査 M1）の再発防止。
  const headerColor = async (path: string) => {
    await page.goto(path);
    return page
      .locator('.header-links a')
      .first()
      .evaluate((el) => getComputedStyle(el).color);
  };
  const homeColor = await headerColor('/ja/');
  expect(homeColor).toBe('rgb(88, 102, 122)');
  expect(await headerColor('/ja/projects/uroboe/')).toBe(homeColor);
  expect(await headerColor('/en/projects/uroboe/')).toBe(homeColor);
});
test('project directory lists inactive projects last and demoted', async ({
  page,
}) => {
  await page.goto('/ja/projects/');
  const cards = page.locator('#projects .catalog-card');
  await expect(cards.last()).toHaveAttribute('data-availability', 'inactive');
  await expect(cards.nth(-2)).toHaveAttribute('data-availability', 'inactive');
  const names = await cards.locator('h3').allTextContents();
  expect(
    names
      .slice(-2)
      .map((name) => name.trim())
      .sort(),
  ).toEqual(['Deeple', 'Deeplik']);
});
test('direct release bytes available for deterministic download test', async () => {
  test.skip(!oneclipAvailable, 'OneClip distribution is currently stopped');
  expect((await readFile('.artifacts/releases/OneClip-1.0.1.zip')).length).toBe(
    3821021,
  );
});
test('directory search combines criteria, clears empty results and stays local', async ({
  page,
}) => {
  for (const [section, query] of [
    ['apps', 'CHARMSHELF'],
    ['projects', 'imagecrate'],
    ['skills', 'skills updater'],
  ]) {
    await page.goto('/en/' + section + '/');
    const input = page.getByRole('searchbox');
    await input.fill(query);
    await expect(page.locator('[data-entry]:visible')).toHaveCount(1);
    if (section === 'apps') {
      await expect(page.getByRole('status')).toHaveText('1 app');
      await page.locator('[data-key=kind]').selectOption('web');
      await expect(page.locator('[data-entry]:visible')).toHaveCount(0);
    }
    await input.fill('no-such-entry-12345');
    await expect(page.locator('[data-entry]:visible')).toHaveCount(0);
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('');
    if (section === 'projects') {
      await expect(page.locator('[data-entry]:visible')).toHaveCount(8);
      while (await page.locator('[data-more]').isVisible())
        await page.locator('[data-more]').click();
    }
    await expect(page.locator('[data-entry]:visible')).toHaveCount(
      section === 'apps'
        ? apps.length
        : section === 'skills'
          ? showcasedSkills.length
          : showcasedProjects.length,
    );
    expect(new URL(page.url()).search).toBe('');
  }
});

test('support, license and data disclosures follow the bilingual catalog', async ({
  request,
}) => {
  for (const lang of ['ja', 'en'] as const) {
    const support = await (await request.get('/' + lang + '/support/')).text();
    for (const app of appDetails) {
      const path = '/' + lang + '/apps/' + app.id + '/';
      expect(support).toContain('href="' + path + '"');
      const contact =
        app.supportUrl ??
        app.distributions.find((d) => d.kind === 'store')?.url;
      if (contact) expect(support).toContain('href="' + contact + '"');
      const detail = await (await request.get(path)).text();
      const license =
        app.license === 'store-terms'
          ? lang === 'ja'
            ? '使用許諾契約'
            : 'license agreement'
          : app.license;
      expect(detail).toContain(license);
      const privacy = detail.indexOf('class="data-notice"');
      expect(privacy).toBeGreaterThan(0);
      if (app.distributions.length)
        expect(detail.indexOf('class="download-option"')).toBeGreaterThan(
          privacy,
        );
    }
  }
});

test('catalog distinguishes internal details from external sources and keeps project status visible once', async ({
  page,
}) => {
  for (const lang of ['ja', 'en'] as const) {
    for (const [section, count] of [
      ['apps', apps.length],
      ['projects', showcasedProjects.length],
      ['skills', showcasedSkills.length],
    ] as const) {
      await page.goto('/' + lang + '/' + section + '/');
      const directions = await page
        .locator('.catalog-card-link')
        .evaluateAll((links) =>
          links.map((link) => getComputedStyle(link, '::after').content),
        );
      expect(directions.length).toBe(count);
      expect(directions.every((value) => value.includes('→'))).toBe(true);
      await expect(
        page.locator('.catalog-source').filter({ hasNotText: '↗' }),
      ).toHaveCount(0);
    }
    for (const id of ['mori', 'imagecrate', 'deeple']) {
      const project = showcasedProjects.find((entry) => entry.id === id)!;
      await page.goto('/' + lang + '/projects/' + id + '/');
      const status = projectStatus(project, lang);
      await expect(page.locator('.app-hero-meta')).toContainText(status);
      await expect(page.locator('.download-panel')).toHaveCount(
        project.repository ? 1 : 0,
      );
      await expect(page.locator('.app-hero-get')).toHaveCount(
        project.repository ? 1 : 0,
      );
      if (project.repository)
        await expect(page.locator('.download-panel')).not.toContainText(status);
    }
  }
});

test('platform filters, device aliases and recovery agree', async ({
  page,
}) => {
  await page.goto('/ja/apps/');
  const search = page.getByRole('searchbox');
  const platform = page.locator('[data-platform]');
  const results = page.locator('[data-app-card]:visible h3');
  await platform.selectOption('iPhone');
  const names = await results.allTextContents();
  expect(names).toContain('CharmShelf');
  await platform.selectOption('iPad');
  await expect(results).toContainText(['CharmShelf']);
  await platform.selectOption('');
  for (const text of ['iPhone', 'ｉＯＳ']) {
    await search.fill(text);
    await expect(results).toHaveText(names);
  }
  if (oneclipAvailable) {
    await search.fill('スクリーンショット');
    await expect(results).toHaveText(['OneClip']);
  }
  await search.fill('');
  await platform.selectOption('Android');
  await page.locator('[data-key=kind]').selectOption('store');
  await expect(page.locator('[data-empty]')).toBeVisible();
  await page.locator('[data-empty] button').click();
  await expect(search).toBeFocused();
  await expect(results).toHaveCount(apps.length);
  await page.goto('/ja/skills/');
  await search.fill('GitHub');
  expect(await page.locator('[data-entry]:visible').count()).toBeLessThan(
    showcasedSkills.length,
  );
});

test('Android selection survives detail, language and reload with warnings first', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/ja/apps/');
  const first = page.locator('[data-entry]').first();
  expect((await first.boundingBox())!.y).toBeLessThan(430);
  await expect(page.getByRole('searchbox')).toHaveCSS('font-size', '16px');
  await page.getByRole('searchbox').fill('CharmShelf');
  await page.locator('[data-platform]').selectOption('Android');
  await page.locator('[data-brand=charmshelf] .catalog-card-link').click();
  await page.locator('.app-hero-get').click();
  await expect(page.locator('.download-option').first()).toContainText(
    'Android',
  );
  await expect(
    page.locator('.install-notice + .download-option'),
  ).toContainText('Android');
  await page.reload();
  await page.locator('.language-switch a[lang=en]').click();
  await expect(page.locator('.download-option').first()).toContainText(
    'Android',
  );
  await page.locator('.back-link').click();
  await expect(page.getByRole('searchbox')).toHaveValue('CharmShelf');
  await expect(page.locator('[data-platform]')).toHaveValue('Android');
  expect(new URL(page.url()).search).toBe('');
  await page.locator('.language-switch a[lang=ja]').click();
  await expect(page.locator('[data-platform]')).toHaveValue('Android');
});
