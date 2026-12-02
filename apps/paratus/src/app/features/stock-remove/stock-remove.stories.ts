import type { Meta, StoryObj } from '@storybook/angular';
import { BATCHES, RICE } from '../../../testing/fixtures';
import { StockRemove } from './stock-remove';

const riceBatches = BATCHES.filter((batch) => batch.productId === RICE.id);

const meta: Meta<StockRemove> = {
  component: StockRemove,
  title: 'Views/StockRemove',
  args: { product: RICE, batches: riceBatches },
};
export default meta;

type Story = StoryObj<StockRemove>;

export const MultipleBatches: Story = {};

export const SingleBatch: Story = { args: { batches: [riceBatches[0]] } };

export const ZeroPrompt: Story = { args: { zeroBatchId: riceBatches[1].id } };

export const NotInStock: Story = { args: { batches: [] } };

export const Loading: Story = { args: { batches: [], loading: true } };

export const WithError: Story = { args: { error: 'errors.generic' } };
