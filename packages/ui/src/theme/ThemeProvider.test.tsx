import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from './ThemeProvider';
import { UIProvider } from '../provider/UIProvider';

describe('ThemeProvider ownership boundary', () => {
  it('leaves native language and direction inheritance untouched without UIProvider', () => {
    const markup = renderToStaticMarkup(<div lang="ar-EG" dir="rtl"><ThemeProvider><span>content</span></ThemeProvider></div>);
    const scope = markup.match(/<div[^>]*data-m3-theme=""[^>]*>/)?.[0];
    expect(scope).toBeDefined();
    expect(scope).not.toContain('lang=');
    expect(scope).not.toContain('dir=');
  });

  it('retains explicit native theme language and direction attributes', () => {
    const markup = renderToStaticMarkup(<ThemeProvider lang="he-IL" dir="rtl"><span>content</span></ThemeProvider>);
    const scope = markup.match(/<div[^>]*data-m3-theme=""[^>]*>/)?.[0];
    expect(scope).toContain('lang="he-IL"');
    expect(scope).toContain('dir="rtl"');
  });

  it('mirrors an actual UIProvider locale and direction during server rendering', () => {
    const markup = renderToStaticMarkup(<UIProvider locale="ar-EG"><ThemeProvider><span>content</span></ThemeProvider></UIProvider>);
    const scope = markup.match(/<div[^>]*data-m3-theme=""[^>]*>/)?.[0];
    expect(scope).toContain('lang="ar-EG"');
    expect(scope).toContain('dir="rtl"');
  });

  it('supports an externally rendered portal container without creating a body portal', () => {
    const content = (
      <ThemeProvider mode="light" portalContainer={null}>
        <span>content</span>
      </ThemeProvider>
    );

    vi.stubGlobal('document', { body: { nodeType: 1 } });
    try {
      const markup = renderToStaticMarkup(content);
      expect(markup).toContain('<span>content</span>');
      expect(markup).not.toContain('data-m3-theme-portal');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('uses generated CSS for the static baseline instead of inline role serialization', () => {
    const markup = renderToStaticMarkup(
      <ThemeProvider mode="light">
        <span>content</span>
      </ThemeProvider>,
    );

    expect(markup).toContain('data-m3-theme=""');
    expect(markup).toContain('data-theme="light"');
    expect(markup).not.toContain('--primary:');
    expect(markup).not.toContain('--font-family-plain:');
  });

  it('serializes runtime role overrides when sourceColor is provided', () => {
    const markup = renderToStaticMarkup(
      <ThemeProvider sourceColor="#6750a4">
        <span>content</span>
      </ThemeProvider>,
    );

    expect(markup).toContain('--primary:');
    expect(markup).toContain('--surface:');
  });

  it('keeps explicit instance custom-property overrides inline', () => {
    const markup = renderToStaticMarkup(
      <ThemeProvider style={{ '--primary': 'hotpink' }}>
        <span>content</span>
      </ThemeProvider>,
    );

    expect(markup).toContain('--primary:hotpink');
  });
});

describe('public theme readers', () => {
  function ThemeName() {
    const { mode, rippleFocus } = useTheme();
    return <span>{mode}:{rippleFocus}</span>;
  }

  it('reads the nearest provider for nested theme scopes', () => {
    const markup = renderToStaticMarkup(
      <ThemeProvider mode="light" rippleFocus="opacity">
        <ThemeName />
        <ThemeProvider mode="dark" rippleFocus="inset-ring">
          <ThemeName />
        </ThemeProvider>
      </ThemeProvider>,
    );
    expect(markup).toContain('<span>light:opacity</span>');
    expect(markup).toContain('<span>dark:inset-ring</span>');
  });

  it('reports a missing provider to public hook callers', () => {
    expect(() => renderToStaticMarkup(<ThemeName />)).toThrow(
      'useTheme must be used within a ThemeProvider',
    );
  });
});
