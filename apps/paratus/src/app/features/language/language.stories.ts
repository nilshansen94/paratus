import type { Meta, StoryObj } from '@storybook/angular';
import { Language } from './language';

const meta: Meta<Language> = {
  component: Language,
  title: 'Views/Language',
  args: { language: 'en' },
};
export default meta;

type Story = StoryObj<Language>;

export const English: Story = {};

export const German: Story = { args: { language: 'de' } };
