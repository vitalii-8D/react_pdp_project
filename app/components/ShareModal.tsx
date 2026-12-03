import { useEffect, useState } from 'react';
import { useFetcher } from 'react-router';
import { SocialPlatform } from '../enums/social-platform.enum';

import { Icons } from './Icons';
import { Modal } from './Modal';
import { paths } from '../lib/paths';
import type { ShareLinks } from '../lib/types';

const COPY_FEEDBACK_MS = 1500;

// Static per-platform metadata; only the URL comes from the server response.
const PLATFORMS = [
  { key: SocialPlatform.Facebook, label: 'Facebook', Icon: Icons.Facebook },
  { key: SocialPlatform.Twitter, label: 'Twitter / X', Icon: Icons.Twitter },
  { key: SocialPlatform.LinkedIn, label: 'LinkedIn', Icon: Icons.LinkedIn },
  { key: SocialPlatform.Telegram, label: 'Telegram', Icon: Icons.Telegram },
  { key: SocialPlatform.Whatsapp, label: 'Whatsapp', Icon: Icons.Whatsapp },
];

interface ShareModalProps {
  postId: string;
  postSlug: string;
  postTitle: string;
  open: boolean;
  onClose: () => void;
}

type ShareLinksResponse = { shareLinks: ShareLinks } | { error: string };

export function ShareModal({ postId, postSlug, postTitle, open, onClose }: ShareModalProps) {
  const fetcher = useFetcher<ShareLinksResponse>();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const shareLinks = fetcher.data && 'shareLinks' in fetcher.data ? fetcher.data.shareLinks : undefined;

  // Only fetched once the modal opens; reopening reuses the links, or retries after a failure.
  useEffect(() => {
    if (open && fetcher.state === 'idle' && !shareLinks) {
      fetcher.load(paths.postShareLinks(postId, postSlug));
    }
    // fetcher identity changes every render by design; only re-run on open/postId change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, postId, postSlug]);

  const errorMsg = fetcher.data && 'error' in fetcher.data ? fetcher.data.error : undefined;

  const copy = async (url: string, key: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((current) => (current === key ? null : current)), COPY_FEEDBACK_MS);
  };

  return (
    <Modal open={open} onClose={onClose} ariaLabelledBy="share-modal-title">
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 text-foreground-faint hover:text-foreground-muted"
        title="Close"
      >
        <Icons.Close />
      </button>

      <h3 id="share-modal-title" className="text-lg font-black text-foreground">
        Share This Post
      </h3>
      <p className="mt-0.5 truncate text-xs text-foreground-faint">&quot;{postTitle}&quot;</p>

      <div className="mt-5 flex flex-col gap-3">
        {fetcher.state !== 'idle' && !shareLinks && !errorMsg && (
          <p className="text-sm text-foreground-faint">Loading share links…</p>
        )}
        {errorMsg && <p className="text-sm text-danger-soft">{errorMsg}</p>}

        {shareLinks &&
          PLATFORMS.map(({ key, label, Icon }) => {
            const url = shareLinks[key];

            return (
              <div
                key={key}
                className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle p-3 transition-colors hover:border-brand-muted"
              >
                <div className="flex items-center gap-3">
                  <Icon />
                  <span className="text-sm font-bold text-foreground-body">{label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-brand-solid px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-brand-solid-strong"
                  >
                    Share Link
                  </a>
                  <button
                    type="button"
                    onClick={() => copy(url, key)}
                    className="flex items-center rounded-lg p-1.5 text-foreground-subtle transition-all hover:bg-surface hover:text-brand"
                    title="Copy link"
                  >
                    <Icons.Copy />
                    {copiedKey === key && <span className="ml-0.5 text-2xs font-bold text-brand">Copied</span>}
                  </button>
                </div>
              </div>
            );
          })}
      </div>
    </Modal>
  );
}
