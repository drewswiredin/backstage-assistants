import { fireEvent, screen, within } from '@testing-library/react';
import { mockApis, renderInTestApp } from '@backstage/frontend-test-utils';
import { assistantsApiRef } from '../api';
import { rootRouteRef } from '../routes';
import { EmbeddedAssistant } from './EmbeddedAssistant';

jest.mock('@assistant-ui/react', () => ({
  AssistantRuntimeProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  useRemoteThreadListRuntime: () => ({
    threads: {
      getState: () => ({
        isLoading: false,
        threadIds: [],
        archivedThreadIds: [],
        mainThreadId: 'new',
        newThreadId: 'new',
        threadItems: {},
      }),
      subscribe: () => () => {},
      switchToThread: jest.fn(),
    },
    thread: {
      getState: () => ({ isRunning: false }),
      append: jest.fn(),
    },
  }),
}));

jest.mock('../collapsible/surface', () => ({
  ConversationSurface: () => null,
}));

jest.mock('../clientTools/ClientToolRegistrations', () => ({
  ClientToolRegistrations: () => null,
}));

jest.mock('../collapsible/useAssistantRuntime', () => ({
  makeRuntimeHook: () => () => ({}),
}));

jest.mock('../collapsible/threadListAdapter', () => ({
  createSingleThreadAdapter: () => ({}),
}));

jest.mock('../collapsible/toolGuards', () => ({
  ToolGuardsProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  useToolGuards: () => ({
    credentialsHeader: () => ({}),
    answerCredentialsRequest: jest.fn(),
  }),
}));

jest.mock('../collapsible/useThreadStatus', () => ({
  useThreadStatus: () => ({
    usageOf: () => undefined,
    statusOf: () => 'read',
    assistantStatus: () => 'read',
  }),
}));

const statusResponse = {
  assistants: [
    {
      id: 'general',
      title: 'BHG General Assistant',
      isDefault: true,
      color: '#7df3e1',
    },
    {
      id: 'developer',
      title: 'BHG Developer Assistant',
      isDefault: false,
      color: '#f5c26b',
    },
    {
      id: 'platform',
      title: 'BHG Platform Assistant',
      isDefault: false,
      color: '#f28b82',
    },
  ],
  defaultAssistant: 'general',
  models: [{ id: 'default-model', provider: 'test', model: 'test-model' }],
  defaultModel: 'default-model',
  requireApproval: [],
};

describe('EmbeddedAssistant picker dropdown', () => {
  it('renders menu items with noWrap typography and without a fixed inline paper width', async () => {
    const onAssistantChange = jest.fn();
    const api = {
      getStatus: jest.fn(async () => statusResponse),
      getBaseUrl: jest.fn(async () => 'http://localhost:7007/api/assistants'),
    };

    renderInTestApp(
      <EmbeddedAssistant
        assistantId="platform"
        active
        clientTools={[]}
        onAssistantChange={onAssistantChange}
        onThreadPick={jest.fn()}
        onThreadChange={jest.fn()}
        onOpenFull={jest.fn()}
        onNew={jest.fn()}
        onClose={jest.fn()}
      />,
      {
        mountedRoutes: {
          '/assistants': rootRouteRef,
        },
        apis: [[assistantsApiRef, api], mockApis.permission()] as never,
      },
    );

    const trigger = await screen.findByRole('button', {
      name: /Assistant: BHG Platform Assistant/i,
    });
    fireEvent.click(trigger);

    const menu = await screen.findByRole('menu');
    const paper = menu.closest('.MuiPopover-paper') as HTMLElement | null;
    expect(paper).not.toBeNull();
    // Menu width must not be hard-locked to the trigger's offsetWidth inline.
    expect(paper!.style.width).toBe('');

    const items = within(menu).getAllByRole('menuitem');
    expect(items).toHaveLength(3);

    for (const title of [
      'BHG General Assistant',
      'BHG Developer Assistant',
      'BHG Platform Assistant',
    ]) {
      const label = within(menu).getByText(title);
      expect(label.className).toContain('MuiTypography-noWrap');
    }

    expect(items[2].className).toContain('Mui-selected');
    expect(within(items[2]).getByText('BHG Platform Assistant')).toBeTruthy();

    fireEvent.click(items[1]);
    expect(onAssistantChange).toHaveBeenCalledWith('developer');
  });
});
