'use client';

import { useId, useRef, useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronRight,
  Compass,
  FileText,
  ImagePlus,
  PanelLeft,
  PanelRight,
  Paperclip,
  Store,
  X,
} from 'lucide-react';
import { DeviceStatusBar } from './DeviceStatusBar';
import { Button } from './ui/button';
import type { ProspectAttachment } from './CustomerProfileV2';
import './CustomerProfileMedia.css';

const PHOTO_INSTRUCTIONS = [
  {
    id: 'storefront-sign',
    label: 'Storefront Sign',
    instruction: 'Front view showing the shop signboard and main entrance clearly.',
    icon: Store,
  },
  {
    id: 'left-view',
    label: 'Left View',
    instruction: 'Stand to the left side to capture the left angle and approach.',
    icon: PanelLeft,
  },
  {
    id: 'right-view',
    label: 'Right View',
    instruction: 'Stand to the right side to capture the right angle and frontage.',
    icon: PanelRight,
  },
  {
    id: 'street-view',
    label: 'Street View',
    instruction: 'Step back to capture the full shop with the street in front.',
    icon: Compass,
  },
] as const;

type Props = {
  customerName: string;
  mode?: 'summary' | 'photos' | 'attachments';
  onOpenAll?: (page: 'photos' | 'attachments') => void;
  onBack?: () => void;
  profilePhoto?: string;
  canEdit?: boolean;
  attachments: ProspectAttachment[];
  onAttachmentsChange: (attachments: ProspectAttachment[]) => void;
};
export function CustomerProfileMedia({
  customerName,
  mode = 'summary',
  onOpenAll,
  onBack,
  profilePhoto,
  canEdit = true,
  attachments,
  onAttachmentsChange,
}: Props) {
  const id = useId();
  const photosInput = useRef<HTMLInputElement>(null);
  const filesInput = useRef<HTMLInputElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const instructionDialog = useRef<HTMLDialogElement>(null);
  const pendingInstructionRef = useRef<string | null>(null);
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const photos = attachments.filter((item) => item.type.startsWith('image/'));
  const documents = attachments.filter(
    (item) => !item.type.startsWith('image/'),
  );
  const documentAccept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv';
  const openInstructionChooser = () => {
    if (busy) return;
    instructionDialog.current?.showModal();
  };
  const chooseInstruction = (label: string) => {
    pendingInstructionRef.current = label;
    instructionDialog.current?.close();
    photosInput.current?.click();
  };
  const addFiles = async (
    files: FileList | null,
    photosOnly: boolean,
    instructionLabel?: string | null,
  ) => {
    if (!files?.length || busy) return;
    const types = photosOnly
      ? ['image/jpeg', 'image/png', 'image/webp']
      : [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'text/plain',
          'text/csv',
        ];
    const accepted = Array.from(files).filter(
      (file) =>
        (photosOnly
          ? types.includes(file.type)
          : !file.type.startsWith('image/') &&
            (types.includes(file.type) ||
              documentAccept
                .split(',')
                .some((extension) =>
                  file.name.toLowerCase().endsWith(extension),
                ))) && file.size <= 10 * 1024 * 1024,
    );
    setError(
      accepted.length < files.length
        ? `Choose ${photosOnly ? 'JPG, PNG or WebP' : 'PDF, Word, Excel, PowerPoint or text'} files up to 10 MB each.`
        : '',
    );
    if (!accepted.length) return;
    setBusy(true);
    try {
      let matchingCount = instructionLabel
        ? photos.filter(
            (photo) =>
              photo.name === instructionLabel ||
              photo.name.startsWith(`${instructionLabel} (`),
          ).length
        : 0;
      const added = await Promise.all(
        accepted.map(
          (file) =>
            new Promise<ProspectAttachment>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result !== 'string') {
                  reject(new Error('Could not read file'));
                  return;
                }
                const nextIndex = ++matchingCount;
                const photoName = instructionLabel
                  ? nextIndex > 1
                    ? `${instructionLabel} (${nextIndex})`
                    : instructionLabel
                  : file.name;
                resolve({
                  id: crypto.randomUUID(),
                  name: photoName,
                  type: file.type,
                  size: file.size,
                  url: reader.result,
                });
              };
              reader.onerror = () => reject(new Error('Could not read file'));
              reader.readAsDataURL(file);
            }),
        ),
      );
      onAttachmentsChange([...attachments, ...added]);
    } catch {
      setError('Could not read the files. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  const photoItems = [
    ...(profilePhoto
      ? [
          {
            id: 'profile-photo',
            url: profilePhoto,
            name: 'Profile photo',
            profile: true,
          },
        ]
      : []),
    ...photos.map((photo) => ({ ...photo, profile: false })),
  ];
  const summary = mode === 'summary';
  const renderPhotos = () => (
    <section className="se-profile-media-card" aria-label="Customer photos">
      {photoItems.length ? (
        <div className="se-profile-media-grid">
          {(summary ? photoItems.slice(0, 4) : photoItems).map((photo) => (
            <div className="se-profile-media-photo-item" key={photo.id}>
              <button
                type="button"
                className="se-profile-media-photo"
                aria-label={`View ${photo.name}`}
                onClick={() => {
                  setPreview({ url: photo.url, name: photo.name });
                  viewer.current?.showModal();
                }}
              >
                <Image
                  src={photo.url}
                  alt={
                    photo.profile ? `${customerName} profile photo` : photo.name
                  }
                  width={180}
                  height={130}
                  unoptimized
                />
                <span>{photo.name}</span>
              </button>
              {!summary && canEdit && !photo.profile && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="se-profile-media-remove"
                  aria-label={`Remove photo ${photo.name}`}
                  onClick={() =>
                    onAttachmentsChange(
                      attachments.filter((item) => item.id !== photo.id),
                    )
                  }
                >
                  <X size={14} />
                </Button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="se-profile-media-empty">
          <ImagePlus size={26} aria-hidden="true" />
          <p>No photos yet</p>
        </div>
      )}
      {canEdit && (
        <Button
          variant="outline"
          className="se-profile-media-add"
          disabled={busy}
          onClick={openInstructionChooser}
        >
          <Camera size={16} aria-hidden="true" />
          {busy ? 'Adding…' : 'Add photo'}
        </Button>
      )}
    </section>
  );
  const renderFiles = () => (
    <section
      className="se-profile-media-card"
      aria-label="Customer attachments"
    >
      {documents.length ? (
        <ul
          className={`se-profile-media-files ${summary ? 'is-preview-row' : ''}`}
        >
          {(summary ? documents.slice(0, 2) : documents).map((file) => (
            <li key={file.id}>
              <a
                href={file.url}
                download={file.name}
                aria-label={`${file.type.startsWith('image/') ? 'View' : 'Download'} ${file.name}`}
                onClick={(event) => {
                  if (file.type.startsWith('image/')) {
                    event.preventDefault();
                    setPreview({ url: file.url, name: file.name });
                    viewer.current?.showModal();
                  }
                }}
              >
                <span className="se-profile-media-file-icon">
                  {file.type.startsWith('image/') ? (
                    <Image
                      src={file.url}
                      alt=""
                      width={44}
                      height={44}
                      unoptimized
                    />
                  ) : (
                    <FileText size={22} />
                  )}
                </span>
                <span className="se-profile-media-file-copy">
                  <strong>{file.name}</strong>
                  <small>
                    {file.name.split('.').pop()?.toUpperCase() || 'Document'} ·{' '}
                    {file.size < 1024 * 1024
                      ? `${Math.max(1, Math.round(file.size / 1024))} KB`
                      : `${(file.size / (1024 * 1024)).toFixed(1)} MB`}
                  </small>
                </span>
              </a>
              {!summary && canEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove attachment ${file.name}`}
                  onClick={() =>
                    onAttachmentsChange(
                      attachments.filter((item) => item.id !== file.id),
                    )
                  }
                >
                  <X size={16} />
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="se-profile-media-empty">
          <Paperclip size={26} aria-hidden="true" />
          <p>No attachments yet</p>
        </div>
      )}
      {canEdit && (
        <>
          <Button
            variant="outline"
            className="se-profile-media-add"
            disabled={busy}
            onClick={() => filesInput.current?.click()}
          >
            <Paperclip size={16} aria-hidden="true" />
            {busy ? 'Adding…' : 'Add attachment'}
          </Button>
          <p className="se-profile-media-note">
            PDF, Word, Excel, PowerPoint or text · Up to 10 MB each
          </p>
        </>
      )}
    </section>
  );
  const content = summary ? (
    <>
      <div className="se-profile-media-section-heading">
        <h2>
          Photos
        </h2>
        {photoItems.length > 2 && (
          <Button
            variant="link"
            aria-label={`See all ${photoItems.length} photos`}
            onClick={() => onOpenAll?.('photos')}
          >
            See all
            <ChevronRight size={14} />
          </Button>
        )}
      </div>
      {renderPhotos()}
      <div className="se-profile-media-section-heading">
        <h2>
          Attachments
        </h2>
        {documents.length > 2 && (
          <Button
            variant="link"
            aria-label={`See all ${documents.length} attachments`}
            onClick={() => onOpenAll?.('attachments')}
          >
            See all
            <ChevronRight size={14} />
          </Button>
        )}
      </div>
      {renderFiles()}
    </>
  ) : mode === 'photos' ? (
    renderPhotos()
  ) : (
    renderFiles()
  );
  const auxiliary = (
    <>
      <input
        ref={photosInput}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp"
        aria-label="Choose customer photos"
        onChange={(event) => {
          const instructionLabel = pendingInstructionRef.current;
          pendingInstructionRef.current = null;
          void addFiles(event.target.files, true, instructionLabel);
          event.target.value = '';
        }}
      />
      <dialog
        ref={instructionDialog}
        className="se-photo-instruction-dialog"
        aria-labelledby={`${id}-instruction-title`}
        onClose={() => {
          /* Preserve pendingInstructionRef if triggered before file selection. */
        }}
      >
        <header>
          <div>
            <h2 id={`${id}-instruction-title`}>Choose Photo Instruction</h2>
            <p>Select the shot guide before taking or adding a photo.</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close photo instruction chooser"
            onClick={() => {
              pendingInstructionRef.current = null;
              instructionDialog.current?.close();
            }}
          >
            <X size={18} />
          </Button>
        </header>
        <div className="se-photo-instruction-list">
          {PHOTO_INSTRUCTIONS.map((item) => {
            const StepIcon = item.icon;
            const hasPhoto = photos.some(
              (photo) =>
                photo.name === item.label ||
                photo.name.startsWith(`${item.label} (`),
            );
            return (
              <button
                key={item.id}
                type="button"
                className={`se-photo-instruction-option ${hasPhoto ? 'is-captured' : ''}`}
                onClick={() => chooseInstruction(item.label)}
              >
                <span className="se-photo-instruction-icon" aria-hidden="true">
                  <StepIcon size={18} />
                </span>
                <span className="se-photo-instruction-copy">
                  <strong>{item.label}</strong>
                  <small>{item.instruction}</small>
                </span>
                {hasPhoto ? (
                  <span className="se-photo-instruction-badge">
                    <Check size={12} aria-hidden="true" /> Added
                  </span>
                ) : (
                  <ChevronRight
                    size={16}
                    className="se-photo-instruction-chevron"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </dialog>
      <input
        ref={filesInput}
        type="file"
        hidden
        multiple
        accept={documentAccept}
        aria-label="Choose customer attachments"
        onChange={(event) => {
          void addFiles(event.target.files, false);
          event.target.value = '';
        }}
      />
      {error && (
        <p className="se-profile-media-error" role="alert">
          {error}
        </p>
      )}
      <dialog
        ref={viewer}
        className="se-profile-media-viewer"
        aria-labelledby={`${id}-preview-title`}
        onClose={() => setPreview(null)}
      >
        <header>
          <h2 id={`${id}-preview-title`}>{preview?.name || 'Photo preview'}</h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close photo preview"
            onClick={() => viewer.current?.close()}
          >
            <X size={20} />
          </Button>
        </header>
        {preview && (
          <Image
            src={preview.url}
            alt={preview.name}
            width={800}
            height={600}
            unoptimized
          />
        )}
      </dialog>
    </>
  );
  if (summary)
    return (
      <>
        {content}
        {auxiliary}
      </>
    );
  return (
    <section
      className="se-profile-media-page"
      aria-label={
        mode === 'photos' ? 'All customer photos' : 'All customer attachments'
      }
    >
      <header>
        <DeviceStatusBar time="5:10" />
        <div className="se-profile-media-page-title">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back to customer profile"
            onClick={onBack}
          >
            <ArrowLeft size={24} />
          </Button>
          <h1>{mode === 'photos' ? 'Photos' : 'Attachments'}</h1>
          <span aria-hidden="true" />
        </div>
      </header>
      <div className="se-profile-media-page-body">
        {content}
        {auxiliary}
      </div>
    </section>
  );
}
