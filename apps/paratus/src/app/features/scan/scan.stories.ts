import type { Meta, StoryObj } from '@storybook/angular';
import { Scan } from './scan';

const meta: Meta<Scan> = {
  component: Scan,
  title: 'Views/Scan',
};
export default meta;

type Story = StoryObj<Scan>;

export const Add: Story = { args: { mode: 'add' } };

export const Remove: Story = { args: { mode: 'remove' } };

export const Scanning: Story = { args: { loading: true } };

export const WaitingForRateLimit: Story = {
  args: { loading: true, waitSeconds: 23 },
};
