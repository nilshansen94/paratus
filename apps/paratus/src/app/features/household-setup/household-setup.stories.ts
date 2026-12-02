import type { Meta, StoryObj } from '@storybook/angular';
import { HouseholdSetup } from './household-setup';

const meta: Meta<HouseholdSetup> = {
  component: HouseholdSetup,
  title: 'Views/HouseholdSetup',
};
export default meta;

type Story = StoryObj<HouseholdSetup>;

export const Default: Story = {};

export const Loading: Story = { args: { loading: true } };

export const WithError: Story = { args: { error: 'errors.generic' } };
