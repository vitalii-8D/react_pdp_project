import { useEffect, useState, type SubmitEvent } from 'react';
import { useFetcher } from 'react-router';
import { createClient } from 'graphql-ws';

import {
  CHAT_MESSAGE_ADDED_SUBSCRIPTION,
  CHAT_ROOM_PRESENCE_SUBSCRIPTION,
  type ChatMessageAddedSubscription,
  type ChatRoomPresenceSubscription,
} from '../lib/graphql/chat-v2-browser';
import { ChatFormField } from '../enums/chat-form-field.enum';
import { ChatPresenceEventType } from '../enums/chat-presence-event-type.enum';
import { paths } from '../lib/paths';
import type { ChatMessageEntity, ChatRoomEntity } from '../lib/types';
import { Badge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import { ChatMessageBubble } from './ChatMessageBubble';
import { Input } from './Input';

type ChatMutationResult = { error: string } | { ok: true };

interface ChatWindowV2Props {
  graphqlWsUrl: string;
  token: string;
  room: ChatRoomEntity;
  messages: ChatMessageEntity[];
  currentUserId: string;
  isAdmin: boolean;
}

export function ChatWindowV2({
  graphqlWsUrl,
  token,
  room,
  messages: initialMessages,
  currentUserId,
  isAdmin,
}: ChatWindowV2Props) {
  const otherParticipant = room.isDirect
    ? room.participants.find((participant) => participant.id !== currentUserId)
    : undefined;
  const displayName = otherParticipant?.name ?? room.name;

  const [messages, setMessages] = useState<ChatMessageEntity[]>(initialMessages);
  const [connected, setConnected] = useState(false);
  const [presence, setPresence] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [broadcastDraft, setBroadcastDraft] = useState('');

  // Sending a message / broadcasting are route actions now (see chat-v2.$roomId.tsx and
  // chat-v2.broadcast.tsx), so pending/error state comes from the fetchers instead of local
  // `sending`/`broadcasting` flags and a hand-rolled `fetch` call.
  const sendFetcher = useFetcher<ChatMutationResult>();
  const broadcastFetcher = useFetcher<ChatMutationResult>();
  const sending = sendFetcher.state !== 'idle';
  const broadcasting = broadcastFetcher.state !== 'idle';

  // One effect owns the whole connection: create the client, subscribe to the room, and dispose of
  // everything together. The window is keyed by room (see chat-v2.$roomId.tsx), and the handlers
  // only call state setters, so there are no changing callbacks to keep in refs.
  useEffect(() => {
    const client = createClient({
      url: graphqlWsUrl,
      connectionParams: () => ({ authorization: `Bearer ${token}` }),
      on: {
        connected: () => setConnected(true),
        closed: () => setConnected(false),
      },
    });
    const handleSubscriptionError = (err: unknown) =>
      setError(err instanceof Error ? err.message : 'Subscription error.');

    const unsubscribeMessages = client.subscribe<ChatMessageAddedSubscription>(
      { query: CHAT_MESSAGE_ADDED_SUBSCRIPTION, variables: { roomId: room.id } },
      {
        next: ({ data }) => {
          const added = data?.chatMessageAdded;
          if (!added) {
            return;
          }
          // A reconnect can replay a message the history already holds.
          setMessages((prev) => (prev.some((message) => message.id === added.id) ? prev : [...prev, added]));
        },
        error: handleSubscriptionError,
        complete: () => {},
      },
    );

    const unsubscribePresence = client.subscribe<ChatRoomPresenceSubscription>(
      { query: CHAT_ROOM_PRESENCE_SUBSCRIPTION, variables: { roomId: room.id } },
      {
        next: ({ data }) => {
          if (!data) {
            return;
          }
          const { type, userName } = data.chatRoomPresence;
          setPresence(`${userName} ${type === ChatPresenceEventType.Joined ? 'joined' : 'left'} the room`);
        },
        error: handleSubscriptionError,
        complete: () => {},
      },
    );

    return () => {
      unsubscribeMessages();
      unsubscribePresence();
      void client.dispose();
    };
  }, [graphqlWsUrl, token, room.id]);

  useEffect(() => {
    if (sendFetcher.state !== 'idle' || !sendFetcher.data) {
      return;
    }
    if ('error' in sendFetcher.data) {
      setError(sendFetcher.data.error);
    } else {
      setDraft('');
    }
  }, [sendFetcher.state, sendFetcher.data]);

  useEffect(() => {
    if (broadcastFetcher.state !== 'idle' || !broadcastFetcher.data) {
      return;
    }
    if ('error' in broadcastFetcher.data) {
      setError(broadcastFetcher.data.error);
    } else {
      setBroadcastDraft('');
    }
  }, [broadcastFetcher.state, broadcastFetcher.data]);

  function handleSendMessage(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message) {
      return;
    }

    setError(null);
    void sendFetcher.submit({ [ChatFormField.Message]: message }, { method: 'post' });
  }

  function handleBroadcast(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = broadcastDraft.trim();
    if (!message) {
      return;
    }

    setError(null);
    void broadcastFetcher.submit(
      { [ChatFormField.Message]: message },
      { method: 'post', action: paths.chatV2Broadcast() },
    );
  }

  return (
    <div className="flex h-[calc(100dvh-var(--spacing-header)-12rem)] min-h-96 flex-col gap-4">
      <div className="flex shrink-0 items-center justify-between">
        <div>
          <h1 className="text-title text-foreground">{displayName}</h1>
          {!room.isDirect && room.description && (
            <p className="mt-0.5 text-sm text-foreground-subtle">{room.description}</p>
          )}
          {room.isDirect && otherParticipant && (
            <p className="mt-0.5 text-sm text-foreground-subtle">{otherParticipant.email}</p>
          )}
        </div>
        <Badge tone={connected ? 'success' : 'muted'}>
          {connected ? 'Connected (GraphQL subscription)' : 'Connecting...'}
        </Badge>
      </div>

      {presence && <p className="shrink-0 text-xs text-foreground-faint">{presence}</p>}
      {error && <p className="shrink-0 text-sm text-danger">{error}</p>}

      <Card className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <p className="m-auto text-sm text-foreground-faint">No messages yet. Say hello!</p>
        ) : (
          messages.map((message) => {
            const isOwn = message.userId === currentUserId;

            return (
              <ChatMessageBubble
                key={message.id}
                isOwn={isOwn}
                isAnnouncement={!!message.isAdminBroadcast}
                author={message.user.name}
              >
                <p>{message.message}</p>
              </ChatMessageBubble>
            );
          })
        )}
      </Card>

      <div className="shrink-0">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Type a message..."
            className="grow"
          />
          <Button type="submit" disabled={sending || !draft.trim()}>
            Send
          </Button>
        </form>
      </div>

      {isAdmin && !room.isDirect && (
        <Card className="flex shrink-0 flex-col gap-2 border-announcement-accent bg-announcement-subtle/50 p-4">
          <p className="text-sm font-bold text-announcement">Broadcast to all rooms</p>
          <form onSubmit={handleBroadcast} className="flex gap-2">
            <Input
              tone="announcement"
              value={broadcastDraft}
              onChange={(event) => setBroadcastDraft(event.target.value)}
              placeholder="Announcement message..."
              className="grow"
            />
            <Button type="submit" variant="secondary" disabled={broadcasting || !broadcastDraft.trim()}>
              Broadcast
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
