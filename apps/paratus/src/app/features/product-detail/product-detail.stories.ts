import type { Meta, StoryObj } from '@storybook/angular';
import { BATCHES, LOCATIONS, PEAS, RICE } from '../../../testing/fixtures';
import { ProductDetail } from './product-detail';

const meta: Meta<ProductDetail> = {
  component: ProductDetail,
  title: 'Views/ProductDetail',
  args: {
    product: RICE,
    batches: BATCHES.filter((batch) => batch.productId === RICE.id),
    locations: LOCATIONS,
  },
};
export default meta;

type Story = StoryObj<ProductDetail>;

export const Default: Story = {};

export const WithoutOpenFoodFactsDetails: Story = {
  args: {
    product: PEAS,
    batches: BATCHES.filter((batch) => batch.productId === PEAS.id),
  },
};

export const NoStock: Story = { args: { batches: [] } };

export const Loading: Story = {
  args: { product: null, batches: [], loading: true },
};
