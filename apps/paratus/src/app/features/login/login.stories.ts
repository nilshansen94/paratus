import type { Meta, StoryObj } from '@storybook/angular';
import { Login } from './login';

const meta: Meta<Login> = {
  component: Login,
  title: 'Views/Login',
};
export default meta;

type Story = StoryObj<Login>;

export const Default: Story = {};

export const Loading: Story = { args: { loading: true } };

export const WithError: Story = { args: { error: 'errors.generic' } };
