import type { Meta, StoryObj } from '@storybook/angular';
import { BATCHES, LOCATIONS } from '../../../testing/fixtures';
import { StorageLocations } from './storage-locations';

const meta: Meta<StorageLocations> = {
  component: StorageLocations,
  title: 'Views/StorageLocations',
  args: { locations: LOCATIONS, batches: BATCHES },
};
export default meta;

type Story = StoryObj<StorageLocations>;

export const Default: Story = {};

export const WithoutStock: Story = { args: { batches: [] } };

export const Empty: Story = { args: { locations: [], batches: [] } };

export const Loading: Story = {
  args: { locations: [], batches: [], loading: true },
};

export const WithError: Story = { args: { error: 'errors.generic' } };
