import type { Meta, StoryObj } from '@storybook/angular';
import { LOCATIONS, PANTRY, RICE } from '../../../testing/fixtures';
import { StockAdd } from './stock-add';

const meta: Meta<StockAdd> = {
  component: StockAdd,
  title: 'Views/StockAdd',
  args: { product: RICE, locations: LOCATIONS },
};
export default meta;

type Story = StoryObj<StockAdd>;

export const Default: Story = {};

export const LastUsedLocationPreselected: Story = {
  args: { defaultLocationId: PANTRY.id },
};

export const Saving: Story = {
  args: { defaultLocationId: PANTRY.id, loading: true },
};

export const NoProduct: Story = { args: { product: null } };

export const WithError: Story = { args: { error: 'errors.generic' } };
