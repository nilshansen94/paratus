import type { Meta, StoryObj } from '@storybook/angular';
import {BATCHES, CATEGORIZED_BATCHES, GRAINS, LOCATIONS} from '../../../testing/fixtures';
import { StockOverview } from './stock-overview';

const meta: Meta<StockOverview> = {
  component: StockOverview,
  title: 'Views/StockOverview',
  args: {
    batches: BATCHES,
    locations: LOCATIONS,
    categories: [GRAINS],
    selectedLocationId: LOCATIONS[1].id,
  },
};
export default meta;

type Story = StoryObj<StockOverview>;

export const Default: Story = {};

export const Empty: Story = { args: { batches: [] } };

export const Loading: Story = { args: { batches: [], loading: true } };

export const WithCategories: Story = {
  args: {batches: CATEGORIZED_BATCHES, selectedLocationId: null},
};

export const CategoryPage: Story = {
  args: {
    batches: CATEGORIZED_BATCHES,
    selectedLocationId: null,
    categoryId: GRAINS.id,
  },
};
