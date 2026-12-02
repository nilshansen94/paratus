import type { Meta, StoryObj } from '@storybook/angular';
import { MEMBERS } from '../../../testing/fixtures';
import { Members } from './members';

const meta: Meta<Members> = {
  component: Members,
  title: 'Views/Members',
  args: { members: MEMBERS, currentUserId: MEMBERS[0].id },
};
export default meta;

type Story = StoryObj<Members>;

export const AdminWithInvite: Story = {
  args: {
    inviteLink: 'https://paratus.example/invite/abc123',
    inviteValidUntil: '2026-12-09',
  },
};

export const AdminWithoutInvite: Story = {};

export const RegularMember: Story = {
  args: { currentUserId: MEMBERS[1].id },
};

export const LastAdminBlocked: Story = { args: { leaveBlocked: true } };

export const LastAdminDeletesHousehold: Story = {
  args: {
    members: [MEMBERS[0]],
    householdWillBeDeleted: true,
  },
};

export const Loading: Story = { args: { loading: true } };

export const WithError: Story = { args: { error: 'errors.generic' } };

export const Empty: Story = { args: { members: [] } };
