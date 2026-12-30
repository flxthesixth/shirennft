"""Check shared navigation on every exported route at desktop and mobile widths."""
from playwright.sync_api import sync_playwright

ROUTES = ('/', '/submit-wallet', '/ticket-pass')


def run(base):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path='/snap/bin/chromium', args=['--no-sandbox'])
        page = browser.new_page(viewport={'width': 1280, 'height': 800})
        for route in ROUTES:
            page.goto(base + route)
            nav = page.get_by_role('navigation', name='Main navigation')
            nav.wait_for()
            assert nav.get_by_role('link', name='Home').is_visible(), route
            assert nav.get_by_role('link', name='Apply').is_visible(), route
            assert nav.get_by_role('link').all_inner_texts() == ['SHIRΞN', 'Home', 'Collection', 'Apply'], route
            assert page.locator('nav').count() == 1, route
            assert nav.evaluate('(el) => el.getBoundingClientRect().width <= innerWidth'), route
        page.goto(base + '/submit-wallet')
        page.get_by_role('navigation', name='Main navigation').get_by_role('link', name='Collection').click()
        page.locator('.shiren-collection').wait_for()
        assert page.url.endswith('/#collection')
        assert page.get_by_role('button', name='Back').count() == 0
        # Home must work from every page and section, and Back in the browser must undo it.
        for start in ('/#collection', '/#team', '/submit-wallet', '/ticket-pass'):
            page.goto('about:blank')
            page.goto(base + start)
            page.wait_for_timeout(800)
            page.get_by_role('link', name='Home', exact=True).click()
            page.locator('.shiren-hero').wait_for(timeout=5000)
            assert page.url == base + '/', (start, page.url)
        page.get_by_role('link', name='Collection', exact=True).click()
        page.locator('.shiren-collection').wait_for()
        page.get_by_role('link', name='Home', exact=True).click()
        page.locator('.shiren-hero').wait_for(timeout=5000)
        page.go_back()
        page.locator('.shiren-collection').wait_for(timeout=5000)
        # Behind the clear bar the page colour must match the section, or a seam shows.
        for path, section in (('/', '.shiren-home'), ('/#collection', '.shiren-collection'), ('/#team', '.shiren-team'), ('/ticket-pass', '.shiren-clean')):
            page.goto('about:blank')
            page.goto(base + path)
            page.locator(section).wait_for()
            page.wait_for_timeout(800)
            shade = '(el) => getComputedStyle(el).backgroundColor'
            assert page.locator('body').evaluate(shade) == page.locator(section).evaluate(shade), path
        # The bar is solid under the pointer and clears about 1s after it leaves.
        color = '(el) => getComputedStyle(el).backgroundColor'
        nav = page.get_by_role('navigation', name='Main navigation')
        page.mouse.move(600, 40)
        page.wait_for_timeout(500)
        assert nav.evaluate(color) == 'rgb(16, 17, 18)'
        page.mouse.move(600, 600)
        page.wait_for_timeout(700)
        assert nav.evaluate(color) == 'rgb(16, 17, 18)'
        page.wait_for_timeout(1000)
        assert nav.evaluate(color) == 'rgba(0, 0, 0, 0)'
        page.set_viewport_size({'width': 375, 'height': 812})
        for section in ('collection', 'team'):
            page.goto(base + '/#' + section)
            page.locator('.shiren-' + section).wait_for()
            nav = page.get_by_role('navigation', name='Main navigation')
            nav.get_by_role('button', name='Toggle menu').click()
            nav.get_by_role('link', name='Apply').click(timeout=3000)
            page.wait_for_url('**/submit-wallet')
        for route in ROUTES:
            page.goto(base + route)
            nav = page.get_by_role('navigation', name='Main navigation')
            toggle = nav.get_by_role('button', name='Toggle menu')
            assert toggle.is_visible(), route
            assert toggle.get_attribute('aria-expanded') == 'false', route
            toggle.click()
            assert toggle.get_attribute('aria-expanded') == 'true', route
            assert nav.get_by_role('link', name='Apply').is_visible(), route
            assert nav.evaluate('(el) => el.getBoundingClientRect().width <= innerWidth'), route
        browser.close()


if __name__ == '__main__':
    import sys
    run(sys.argv[1])
