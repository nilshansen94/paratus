import type { Meta, StoryObj } from '@storybook/angular';
import { Settings } from './settings';

const meta: Meta<Settings> = {
  component: Settings,
  title: 'Views/Settings',
};
export default meta;

type Story = StoryObj<Settings>;

export const Default: Story = {};
