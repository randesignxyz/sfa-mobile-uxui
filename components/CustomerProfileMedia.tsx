'use client';

import { useId, useRef, useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  FileText,
  ImagePlus,
  Paperclip,
  X,
} from 'lucide-react';
import { DeviceStatusBar } from './DeviceStatusBar';
import { Button } from './ui/button';
import type { ProspectAttachment } from './CustomerProfileV2';
import './CustomerProfileMedia.css';

const PHOTO_INSTRUCTIONS = [
  { id: 'storefront-sign', label: 'Storefront Sign' },
  { id: 'left-view', label: 'Left View' },
  { id: 'right-view', label: 'Right View' },
  { id: 'street-view', label: 'Street View' },
] as const;

type PhotoInstructionId = (typeof PHOTO_INSTRUCTIONS)[number]['id'];

function PhotoGuideIllustration({ viewId }: { viewId: PhotoInstructionId }) {
  return (
    <svg
      className="se-photo-guide-svg"
      viewBox="0 -8 160 120"
      fill="none"
      aria-hidden="true"
    >
      {/* Viewfinder corner brackets */}
      <path
        d="M12 10V2H20M140 2H148V10M148 94V102H140M20 102H12V94"
        stroke="#c9bc7c"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {viewId === 'storefront-sign' && (
        <>
          <path
            d="M32 36L40 24H120L128 36H32Z"
            fill="#ebe4c4"
            stroke="#b49a00"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect
            x="42"
            y="18"
            width="76"
            height="15"
            rx="3"
            fill="#fff8dc"
            stroke="#b49a00"
            strokeWidth="1.6"
          />
          <line
            x1="58"
            y1="25.5"
            x2="102"
            y2="25.5"
            stroke="#8e7800"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <rect
            x="38"
            y="36"
            width="84"
            height="48"
            rx="2"
            fill="#ffffff"
            stroke="#c7cabd"
            strokeWidth="1.5"
          />
          <rect
            x="66"
            y="50"
            width="28"
            height="34"
            rx="2"
            fill="#f4f5ef"
            stroke="#b4b8a9"
            strokeWidth="1.4"
          />
          <line
            x1="80"
            y1="50"
            x2="80"
            y2="84"
            stroke="#c6cabd"
            strokeWidth="1.2"
          />
          <rect x="45" y="48" width="14" height="16" rx="2" fill="#f3f4ee" />
          <rect x="101" y="48" width="14" height="16" rx="2" fill="#f3f4ee" />
        </>
      )}
      {viewId === 'left-view' && (
        <>
          <polygon
            points="28,32 76,20 76,84 28,74"
            fill="#f6edd0"
            stroke="#b49a00"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon
            points="76,20 130,34 130,74 76,84"
            fill="#ffffff"
            stroke="#c7cabd"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <polygon
            points="38,38 66,32 66,44 38,48"
            fill="#ffffff"
            stroke="#b49a00"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect x="88" y="42" width="18" height="24" rx="2" fill="#f2f3ec" />
          <path
            d="M24 88H56M48 83L56 88L48 93"
            stroke="#9c8500"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {viewId === 'right-view' && (
        <>
          <polygon
            points="30,34 84,20 84,84 30,74"
            fill="#ffffff"
            stroke="#c7cabd"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <polygon
            points="84,20 132,32 132,74 84,84"
            fill="#f6edd0"
            stroke="#b49a00"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon
            points="94,32 122,38 122,48 94,44"
            fill="#ffffff"
            stroke="#b49a00"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect x="54" y="42" width="18" height="24" rx="2" fill="#f2f3ec" />
          <path
            d="M136 88H104M112 83L104 88L112 93"
            stroke="#9c8500"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {viewId === 'street-view' && (
        <>
          <rect
            x="44"
            y="22"
            width="72"
            height="36"
            rx="3"
            fill="#ffffff"
            stroke="#c7cabd"
            strokeWidth="1.5"
          />
          <rect
            x="53"
            y="27"
            width="54"
            height="10"
            rx="2"
            fill="#f6edd0"
            stroke="#b49a00"
            strokeWidth="1.4"
          />
          <rect x="70" y="42" width="20" height="16" rx="1.5" fill="#eff1e9" />
          <path
            d="M18 84L52 63H108L142 84"
            stroke="#b7baa8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <line
            x1="80"
            y1="68"
            x2="80"
            y2="86"
            stroke="#9c8500"
            strokeWidth="1.8"
            strokeDasharray="3 3"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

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
  const pendingInstructionRef = useRef<string | null>(null);
  const [instructionPageOpen, setInstructionPageOpen] = useState(false);
  const [selectedGuidePhotoByView, setSelectedGuidePhotoByView] = useState<
    Partial<Record<PhotoInstructionId, string>>
  >({});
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
  const capturedAngleCount = PHOTO_INSTRUCTIONS.filter((item) =>
    photos.some(
      (photo) =>
        photo.name === item.label || photo.name.startsWith(`${item.label} (`),
    ),
  ).length;
  const openInstructionChooser = () => {
    if (busy) return;
    setInstructionPageOpen(true);
  };
  const chooseInstruction = (label: string) => {
    pendingInstructionRef.current = label;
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
      if (instructionLabel) {
        const matchedInstruction = PHOTO_INSTRUCTIONS.find(
          (item) => item.label === instructionLabel,
        );
        if (matchedInstruction) {
          setSelectedGuidePhotoByView((current) => ({
            ...current,
            [matchedInstruction.id]: undefined,
          }));
        }
      }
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
                  width={240}
                  height={180}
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
      {instructionPageOpen && (
        <section
          className="se-photo-guide-page"
          aria-labelledby={`${id}-instruction-title`}
        >
          <header className="se-photo-guide-header">
            <DeviceStatusBar time="5:10" />
            <div className="se-profile-media-page-title">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close photo guide"
                onClick={() => {
                  pendingInstructionRef.current = null;
                  setInstructionPageOpen(false);
                }}
              >
                <ArrowLeft size={24} />
              </Button>
              <h1 id={`${id}-instruction-title`}>Add Outlet Photos</h1>
              <span className="se-photo-guide-count">
                {capturedAngleCount}/{PHOTO_INSTRUCTIONS.length}
              </span>
            </div>
          </header>
          <div className="se-photo-guide-body">
            <div className="se-photo-guide-grid">
              {PHOTO_INSTRUCTIONS.map((item) => {
                const matchingPhotos = photos.filter(
                  (photo) =>
                    photo.name === item.label ||
                    photo.name.startsWith(`${item.label} (`),
                );
                const latestPhoto =
                  matchingPhotos.find(
                    (photo) => photo.id === selectedGuidePhotoByView[item.id],
                  ) || matchingPhotos[matchingPhotos.length - 1];
                return (
                  <div
                    key={item.id}
                    className={`se-photo-guide-slot ${latestPhoto ? 'is-captured' : ''}`}
                  >
                    <div className="se-photo-guide-card">
                      <div className="se-photo-guide-preview-stage">
                        <button
                          type="button"
                          className="se-photo-guide-preview se-photo-guide-preview-btn"
                          disabled={busy}
                          aria-label={
                            latestPhoto
                              ? `View ${latestPhoto.name}`
                              : `Take ${item.label} photo`
                          }
                          onClick={() => {
                            if (latestPhoto) {
                              setPreview({
                                url: latestPhoto.url,
                                name: latestPhoto.name,
                              });
                              viewer.current?.showModal();
                            } else {
                              chooseInstruction(item.label);
                            }
                          }}
                        >
                          {latestPhoto ? (
                            <Image
                              src={latestPhoto.url}
                              alt={item.label}
                              width={240}
                              height={180}
                              unoptimized
                            />
                          ) : (
                            <PhotoGuideIllustration viewId={item.id} />
                          )}
                        </button>
                        {matchingPhotos.length > 1 && (
                          <fieldset
                            className="se-photo-guide-thumbs"
                            aria-label={`${item.label} photos`}
                          >
                            {matchingPhotos.map((photo, index) => {
                              const isSelected = latestPhoto?.id === photo.id;
                              return (
                                <button
                                  key={photo.id}
                                  type="button"
                                  className={`se-photo-guide-thumb-btn ${isSelected ? 'is-selected' : ''}`}
                                  aria-label={`Select ${item.label} photo ${index + 1}`}
                                  aria-pressed={isSelected}
                                  onClick={() =>
                                    setSelectedGuidePhotoByView((current) => ({
                                      ...current,
                                      [item.id]: photo.id,
                                    }))
                                  }
                                >
                                  <Image
                                    src={photo.url}
                                    alt={`${item.label} ${index + 1}`}
                                    width={36}
                                    height={27}
                                    unoptimized
                                  />
                                </button>
                              );
                            })}
                          </fieldset>
                        )}
                      </div>
                      <div className="se-photo-guide-copy">
                        <strong>{item.label}</strong>
                        <button
                          type="button"
                          className="se-photo-guide-capture-btn"
                          disabled={busy}
                          onClick={() => chooseInstruction(item.label)}
                        >
                          <Camera size={13} aria-hidden="true" />
                          {latestPhoto ? 'Take More Photo' : 'Take Photo'}
                        </button>
                      </div>
                    </div>
                    {latestPhoto && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="se-photo-guide-remove"
                        aria-label={`Remove ${latestPhoto.name}`}
                        onClick={() =>
                          onAttachmentsChange(
                            attachments.filter(
                              (attachment) => attachment.id !== latestPhoto.id,
                            ),
                          )
                        }
                      >
                        <X size={13} />
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
            {error && (
              <p className="se-profile-media-error" role="alert">
                {error}
              </p>
            )}
          </div>
          <footer className="se-photo-guide-footer">
            <Button
              type="button"
              variant="default"
              size="lg"
              className="se-photo-guide-done-btn"
              disabled={busy}
              onClick={() => {
                pendingInstructionRef.current = null;
                setInstructionPageOpen(false);
              }}
            >
              Done
            </Button>
          </footer>
        </section>
      )}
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
