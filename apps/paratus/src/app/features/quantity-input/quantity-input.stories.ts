import type { Meta, StoryObj } from '@storybook/angular';
import { QuantityInput } from './quantity-input';

const meta: Meta<QuantityInput> = {
  component: QuantityInput,
  title: 'Components/QuantityInput',
  args: { label: 'Quantity', value: '1' },
};
export default meta;

type Story = StoryObj<QuantityInput>;

export const Default: Story = {};

export const AtMaximum: Story = { args: { value: '3', max: 3 } };

export const Disabled: Story = { args: { disabled: true } };
