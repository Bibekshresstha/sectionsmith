import type { ThemeRegistration } from 'shiki';

/**
 * Sectionsmith code theme. Every token color is at least 7:1 against the code background
 * (#13150F), so the code tab passes WCAG AA (and AAA) contrast, comments included.
 */
export const CODE_BACKGROUND = '#13150F';

export const sectionsmithCodeTheme: ThemeRegistration = {
  name: 'sectionsmith',
  type: 'dark',
  colors: {
    'editor.background': CODE_BACKGROUND,
    'editor.foreground': '#E8E6DE',
  },
  tokenColors: [
    { settings: { foreground: '#E8E6DE', background: CODE_BACKGROUND } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#A2A697', fontStyle: 'italic' } },
    {
      scope: [
        'punctuation.definition.tag.begin.liquid',
        'punctuation.definition.tag.end.liquid',
        'punctuation.definition.tag.liquid',
        'meta.tag.liquid punctuation',
        'punctuation.section.embedded',
        'punctuation.output.liquid',
        'meta.object.liquid punctuation',
      ],
      settings: { foreground: '#8DD18B' },
    },
    {
      scope: ['keyword', 'keyword.control', 'storage', 'entity.name.tag.liquid', 'keyword.control.liquid', 'keyword.operator.expression'],
      settings: { foreground: '#9ADB97' },
    },
    { scope: ['entity.name.tag', 'meta.tag.sgml'], settings: { foreground: '#F2BD8A' } },
    { scope: ['entity.other.attribute-name'], settings: { foreground: '#D3C2FA' } },
    { scope: ['string', 'string.quoted', 'meta.attribute-value'], settings: { foreground: '#EED59A' } },
    { scope: ['constant.numeric', 'constant.language', 'constant.other'], settings: { foreground: '#F6B2B2' } },
    {
      scope: ['support.function', 'entity.name.function', 'support.function.liquid', 'entity.name.filter.liquid'],
      settings: { foreground: '#A6DCF0' },
    },
    { scope: ['variable', 'variable.other', 'variable.language', 'support.variable'], settings: { foreground: '#C9E4F5' } },
    { scope: ['support.type.property-name', 'meta.property-name', 'support.type.property-name.json'], settings: { foreground: '#A6DCF0' } },
    { scope: ['entity.other.attribute-name.class.css', 'entity.name.tag.css', 'entity.other.attribute-name.id.css'], settings: { foreground: '#F2BD8A' } },
    { scope: ['punctuation', 'meta.brace', 'keyword.operator'], settings: { foreground: '#C4C2B9' } },
    { scope: ['invalid'], settings: { foreground: '#FFB4A8' } },
  ],
};
