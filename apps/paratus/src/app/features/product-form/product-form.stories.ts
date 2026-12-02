import type { Meta, StoryObj } from '@storybook/angular';
import { PEAS, RICE } from '../../../testing/fixtures';
import { ProductForm } from './product-form';

const meta: Meta<ProductForm> = {
  component: ProductForm,
  title: 'Views/ProductForm',
};
export default meta;

type Story = StoryObj<ProductForm>;

export const NewProduct: Story = { args: { barcode: '4001234567890' } };

export const NewProductWithoutBarcode: Story = {};

export const CorrectionAsAdmin: Story = {
  args: { product: RICE, isAdmin: true },
};

export const CorrectionAsMember: Story = {
  args: { product: PEAS, isAdmin: false },
};

export const Saving: Story = {
  args: { product: RICE, isAdmin: true, loading: true },
};

export const WithError: Story = {
  args: { barcode: '4001234567890', error: 'errors.generic' },
};
