import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { io, type Socket } from 'socket.io-client';

import { ChatSocketEvent } from '../enums/chat-socket-event.enum';
import { UploadPurpose } from '../enums/upload-purpose.enum';
import { MAX_CHAT_ATTACHMENT_SIZE_BYTES } from '../lib/upload-constraints';
import { cn } from '../lib/cn';
import { paths } from '../lib/paths';
import type { ChatMessageEntity, ChatRoomEntity } from '../lib/types';
import { Badge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import { ChatAttachment, ChatMessageBubble, formatFileSize } from './ChatMessageBubble';
import { Icons } from './Icons';
import { Input } from './Input';

interface PendingAttachment {
  key: string;
  url: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
}

interface PresencePayload {
  userId: string;
  userName: string;
  roomId: string;
}

interface ErrorPayload {
  message: string;
  event: string;
}

interface ChatWindowProps {
  socketUrl: string;
  token: string;
  room: ChatRoomEntity;
  messages: ChatMessageEntity[];
  currentUserId: string;
  isAdmin: boolean;
}

export function ChatWindow({
  socketUrl,
  token,
  room,
  messages: initialMessages,
  currentUserId,
  isAdmin,
}: ChatWindowProps) {
  const otherParticipant = room.isDirect
    ? room.participants.find((participant) => participant.id !== currentUserId)
    : undefined;
  const displayName = otherParticipant?.name ?? room.name;

  const socketRef = useRef<Socket | null>(null);
  const [messages, setMessages] = useState<ChatMessageEntity[]>(initialMessages);
  const [connected, setConnected] = useState(false);
  const [presence, setPresence] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [broadcastDraft, setBroadcastDraft] = useState('');
  const [broadcasting, setBroadcasting] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<PendingAttachment | null>(null);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  // One effect owns the whole connection: connect, subscribe, join - and tear it all down together.
  // The window is keyed by room (see chat.$roomId.tsx), and handlers only call state setters, so
  // there are no changing callbacks to keep in refs.
  useEffect(() => {
    const socket = io(socketUrl, {
      extraHeaders: { Authorization: `Bearer ${token}` },
    });
    socketRef.current = socket;
    const roomId = Number(room.id);

    // `joinedRoom` also carries the room's history, but it is deliberately not applied: the backend
    // loads it without attachments, while the history already in state (from the loader) has them.
    const handleNewMessage = (payload: ChatMessageEntity) => {
      setMessages((prev) => [...prev, payload]);
    };
    const handleUserJoined = (payload: PresencePayload) => {
      setPresence(`${payload.userName} joined the room`);
    };
    const handleUserLeft = (payload: PresencePayload) => {
      setPresence(`${payload.userName} left the room`);
    };
    const handleMessageSent = () => {
      setSending(false);
      setDraft('');
      setPendingAttachment(null);
    };
    const handleBroadcastSent = () => {
      setBroadcasting(false);
      setBroadcastDraft('');
    };
    const handleError = (payload: ErrorPayload) => {
      setSending(false);
      setBroadcasting(false);
      setError(payload.message);
    };

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on(ChatSocketEvent.NewMessage, handleNewMessage);
    socket.on(ChatSocketEvent.UserJoined, handleUserJoined);
    socket.on(ChatSocketEvent.UserLeft, handleUserLeft);
    socket.on(ChatSocketEvent.MessageSent, handleMessageSent);
    socket.on(ChatSocketEvent.BroadcastSent, handleBroadcastSent);
    socket.on(ChatSocketEvent.Error, handleError);

    socket.emit(ChatSocketEvent.JoinRoom, { roomId });

    return () => {
      socket.emit(ChatSocketEvent.LeaveRoom, { roomId });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [socketUrl, token, room.id]);

  function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if ((!message && !pendingAttachment) || !socketRef.current) {
      return;
    }

    setError(null);
    setSending(true);

    socketRef.current.emit(ChatSocketEvent.SendMessage, {
      roomId: Number(room.id),
      message: message || undefined,
      attachments: pendingAttachment ? [pendingAttachment] : undefined,
    });
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    if (file.size > MAX_CHAT_ATTACHMENT_SIZE_BYTES) {
      setAttachmentError(`File is too large. Max size is ${formatFileSize(MAX_CHAT_ATTACHMENT_SIZE_BYTES)}.`);

      return;
    }

    setAttachmentError(null);
    setUploadingAttachment(true);

    try {
      const contentType = file.type || 'application/octet-stream';
      const presignResponse = await fetch(paths.uploadsPresign(), {
        method: 'POST',
        body: new URLSearchParams({
          purpose: UploadPurpose.ChatAttachment,
          fileName: file.name,
          contentType,
        }),
      });
      const presignData = await presignResponse.json();
      if (!presignResponse.ok || presignData.error) {
        throw new Error(presignData.error ?? 'Could not prepare the upload.');
      }

      const { uploadUrl, publicUrl, key } = presignData as { uploadUrl: string; publicUrl: string; key: string };

      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': contentType },
      });
      if (!uploadResponse.ok) {
        throw new Error('Could not upload the file.');
      }

      setPendingAttachment({
        key,
        url: publicUrl,
        originalFileName: file.name,
        mimeType: contentType,
        sizeBytes: file.size,
      });
    } catch (uploadError) {
      setAttachmentError(uploadError instanceof Error ? uploadError.message : 'Upload failed.');
    } finally {
      setUploadingAttachment(false);
    }
  }

  function handleBroadcast(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const message = broadcastDraft.trim();
    if (!message || !socketRef.current) {
      return;
    }

    setError(null);
    setBroadcasting(true);

    socketRef.current.emit(ChatSocketEvent.AdminBroadcast, { message });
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
        <Badge tone={connected ? 'success' : 'muted'}>{connected ? 'Connected' : 'Connecting...'}</Badge>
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
                {message.message && <p>{message.message}</p>}
                {message.attachments.length > 0 && (
                  <div className={cn('flex flex-col gap-2', message.message && 'mt-2')}>
                    {message.attachments.map((attachment) => (
                      <ChatAttachment key={attachment.id} attachment={attachment} isOwn={isOwn} />
                    ))}
                  </div>
                )}
              </ChatMessageBubble>
            );
          })
        )}
      </Card>

      <div className="flex shrink-0 flex-col gap-1.5">
        {pendingAttachment && (
          <div className="flex w-fit items-center gap-2 rounded-xl border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground-secondary">
            <Icons.Attachment className="size-4 shrink-0 text-foreground-faint" />
            <span className="max-w-50 truncate">{pendingAttachment.originalFileName}</span>
            <button
              type="button"
              onClick={() => setPendingAttachment(null)}
              className="text-foreground-faint hover:text-danger"
              aria-label="Remove attachment"
            >
              <Icons.Close />
            </button>
          </div>
        )}
        {uploadingAttachment && <p className="text-xs text-foreground-subtle">Uploading attachment…</p>}
        {attachmentError && <p className="text-xs text-danger">{attachmentError}</p>}

        <form onSubmit={handleSendMessage} className="flex gap-2">
          <label className="flex cursor-pointer items-center justify-center rounded-xl border border-border px-3 text-foreground-subtle hover:bg-surface-subtle">
            <Icons.Attachment />
            <input type="file" className="hidden" onChange={(event) => void handleFileChange(event)} />
          </label>
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Type a message..."
            className="grow"
          />
          <Button type="submit" disabled={sending || uploadingAttachment || (!draft.trim() && !pendingAttachment)}>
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
