import type { Meta, StoryObj } from '@storybook/angular';
import { BATCHES } from '../../../testing/fixtures';
import { StockOverview } from './stock-overview';

const meta: Meta<StockOverview> = {
  component: StockOverview,
  title: 'Views/StockOverview',
  args: { batches: BATCHES },
};
export default meta;

type Story = StoryObj<StockOverview>;

export const Default: Story = {};

export const Empty: Story = { args: { batches: [] } };

export const Loading: Story = { args: { batches: [], loading: true } };

export const WithError: Story = {
  args: { batches: [], error: 'errors.network' },
};
