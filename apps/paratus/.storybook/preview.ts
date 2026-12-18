import {
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
  type Preview,
} from '@storybook/angular';
import { provideViewTesting } from '../src/testing/providers';
import { StoryLocale } from './story-locale';

const preview: Preview = {
  decorators: [
    applicationConfig({ providers: provideViewTesting() }),
    moduleMetadata({ imports: [StoryLocale] }),
    componentWrapperDecorator(
      (story) =>
        `<app-story-locale [lang]="lang"></app-story-locale><div class="ion-page">${story}</div>`,
      ({ globals }) => ({ lang: globals['locale'] === 'de' ? 'de' : 'en' }),
    ),
  ],
  globalTypes: {
    locale: {
      description: 'UI language',
      toolbar: {
        title: 'Language',
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'de', title: 'Deutsch' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { locale: 'en' },
};

export default preview;
