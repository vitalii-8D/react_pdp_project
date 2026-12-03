import { useEffect, useRef } from 'react';
import { Form, Link, useNavigation } from 'react-router';

import { ChatFormField } from '../enums/chat-form-field.enum';
import type { ChatRoomEntity } from '../lib/types';
import { Card } from './Card';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { PageHeader } from './PageHeader';
import { TextField } from './TextField';
import { UserSearch } from './UserSearch';

type CreateRoomActionData = { error: string } | { ok: true } | undefined;

interface ChatRoomListProps {
  title: string;
  subtitle: string;
  rooms: ChatRoomEntity[];
  directRooms: ChatRoomEntity[];
  currentUserId: string;
  isAdmin: boolean;
  actionData: CreateRoomActionData;
  roomPath: (id: string) => string;
  searchAction: string;
  startDmAction: string;
  formIdPrefix: string;
}

// Shared by chat.tsx (Socket.IO) and chat-v2.tsx (GraphQL subscriptions) - the two transports
// render an identical room list / DM search / room-creation form, differing only in copy, the
// room link target, and the resource routes UserSearch posts to.
export function ChatRoomList({
  title,
  subtitle,
  rooms,
  directRooms,
  currentUserId,
  isAdmin,
  actionData,
  roomPath,
  searchAction,
  startDmAction,
  formIdPrefix,
}: ChatRoomListProps) {
  const navigation = useNavigation();
  const pending = navigation.state === 'submitting';
  const createFormRef = useRef<HTMLFormElement>(null);

  // A created room shows up in the revalidated list - clear the form for the next one.
  useEffect(() => {
    if (actionData && 'ok' in actionData) {
      createFormRef.current?.reset();
    }
  }, [actionData]);

  return (
    <div className="flex flex-col gap-section">
      <PageHeader title={title} description={subtitle} />

      {rooms.length === 0 ? (
        <EmptyState title="No chat rooms yet." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => (
            <Link key={room.id} to={roomPath(room.id)}>
              <Card className="h-full p-5 transition-all hover:border-brand-accent hover:shadow-md">
                <h2 className="font-bold text-foreground">{room.name}</h2>
                {room.description && <p className="mt-1 text-sm text-foreground-subtle">{room.description}</p>}
              </Card>
            </Link>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-black tracking-tight text-foreground">Direct Messages</h2>
          <p className="mt-1 text-sm text-foreground-subtle">Search for a user to start a private conversation.</p>
        </div>

        <UserSearch searchAction={searchAction} startDmAction={startDmAction} />

        {directRooms.length > 0 && (
          <div className="flex flex-col gap-3">
            {directRooms.map((room) => {
              const otherParticipant = room.participants.find((participant) => participant.id !== currentUserId);

              return (
                <Link key={room.id} to={roomPath(room.id)}>
                  <Card className="p-4 transition-all hover:border-brand-accent hover:shadow-md">
                    <h3 className="font-bold text-foreground">{otherParticipant?.name ?? room.name}</h3>
                    {otherParticipant && <p className="text-sm text-foreground-subtle">{otherParticipant.email}</p>}
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {isAdmin && (
        <Card className="flex flex-col gap-4 p-6">
          <h2 className="font-bold text-foreground">Create a room</h2>
          {actionData && 'error' in actionData && <p className="text-sm text-danger">{actionData.error}</p>}
          <Form ref={createFormRef} method="post" className="flex flex-col gap-4">
            <TextField id={`${formIdPrefix}-room-name`} name={ChatFormField.Name} label="Name" required />
            <TextField
              id={`${formIdPrefix}-room-description`}
              name={ChatFormField.Description}
              label="Description (optional)"
            />
            <Button type="submit" disabled={pending}>
              {pending ? 'Creating...' : 'Create room'}
            </Button>
          </Form>
        </Card>
      )}
    </div>
  );
}
