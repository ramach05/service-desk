import { config } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';

import enMessages from '../i18n/locales/en.json';
import ruMessages from '../i18n/locales/ru.json';

const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: 'ru',
  fallbackLocale: 'en',
  messages: { ru: ruMessages, en: enMessages },
});

config.global.plugins = [i18n];
