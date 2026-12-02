import type { Meta, StoryObj } from '@storybook/angular';
import { Reminders } from './reminders';

const meta: Meta<Reminders> = {
  component: Reminders,
  title: 'Views/Reminders',
};
export default meta;

type Story = StoryObj<Reminders>;

export const Default: Story = { args: { leadTimesDays: [30, 14] } };

export const Empty: Story = { args: { leadTimesDays: [] } };

export const LimitReached: Story = { args: { leadTimesDays: [30, 14, 7] } };

export const Loading: Story = { args: { loading: true } };
