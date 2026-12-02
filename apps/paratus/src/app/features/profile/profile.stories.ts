import type { Meta, StoryObj } from '@storybook/angular';
import { Profile } from './profile';

const meta: Meta<Profile> = {
  component: Profile,
  title: 'Views/Profile',
  args: {
    displayName: 'Anna Example',
    email: 'anna@example.com',
    role: 'member',
  },
};
export default meta;

type Story = StoryObj<Profile>;

export const Member: Story = {};

export const LastAdminBlocked: Story = {
  args: { role: 'admin', deletionBlocked: true },
};

export const LastAdminDeletesHousehold: Story = {
  args: { role: 'admin', householdWillBeDeleted: true },
};

export const Loading: Story = {
  args: { displayName: null, email: null, role: null, loading: true },
};

export const WithError: Story = { args: { error: 'errors.generic' } };
