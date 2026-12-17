'use client';

import { useId, useRef, useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  FileText,
  ImagePlus,
  Info,
  Paperclip,
  X,
} from 'lucide-react';
import { DeviceStatusBar } from './DeviceStatusBar';
import { Button } from './ui/button';
import { useSettings } from '@/context/SettingsContext';
import type { ProspectAttachment } from './CustomerProfileV2';
import './CustomerProfileMedia.css';

const PHOTO_INSTRUCTIONS_V1 = [
  { id: 'storefront-sign', label: 'Storefront Sign' },
  { id: 'left-view', label: 'Left View' },
  { id: 'right-view', label: 'Right View' },
  { id: 'street-view', label: 'Street View' },
] as const;

const PHOTO_INSTRUCTIONS_V2 = [
  {
    id: 'storefront-front',
    label: 'រូបខាងមុខហាង',
    tip: 'រូបភាពហាង (Profile Picture)៖ ត្រូវថតនៅខាងមុខហាងឱ្យបានច្បាស់។',
  },
  {
    id: 'storefront-surroundings',
    label: 'រូបខាងមុខហាង និងជំវិញ',
    tip: 'រូបភាពខាងមុខហាង៖ បង្ហាញហាងនៅជុំវិញ ឬហាងដែលនៅក្បែរ។',
  },
  {
    id: 'our-and-competitor-display',
    label: 'ទីតាំងលក់ផលិតផលយើង និងគូប្រកួតប្រជែង',
    tip: 'បង្ហាញទីតាំងដែលនឹងលក់ផលិតផល យើង និង ផលិតផលគូប្រកួតដែលកំពុងដាក់លក់',
  },
  {
    id: 'general-display',
    label: 'ទីតាំងលក់ផលិតផលទូទៅ',
    tip: 'បង្ហាញផលិតផលដែលកំពុងលក់នៅក្នុងហាងលក់ស្រាប់',
  },
  {
    id: 'warehouse',
    label: 'ឃ្លាំង',
    tip: 'ថតកន្លែងស្តុកទំនិញ ឬឃ្លាំងខាងក្រោយហាង ដើម្បីបង្ហាញស្ថានភាពស្តុក។',
  },
  {
    id: 'additional-other',
    label: 'រូបបន្ថែមផ្សេង',
    tip: 'ថតរូបភាពបន្ថែមផ្សេងៗ ដូចជា ទូរក្លាសេ ផ្លាកផ្សព្វផ្សាយ ឬចំណុចសំខាន់ៗទៀត។',
  },
] as const;

type PhotoInstructionV2Id = (typeof PHOTO_INSTRUCTIONS_V2)[number]['id'];
type PhotoInstructionId =
  | (typeof PHOTO_INSTRUCTIONS_V1)[number]['id']
  | PhotoInstructionV2Id;

type PhotoInstructionItem = {
  id: PhotoInstructionId;
  label: string;
  tip?: string;
};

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
      {(viewId === 'storefront-front' || viewId === 'storefront-sign') && (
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
      {viewId === 'storefront-surroundings' && (
        <>
          <rect
            x="22"
            y="34"
            width="26"
            height="34"
            rx="2"
            fill="#f5f6f0"
            stroke="#d2d5c9"
            strokeWidth="1.3"
          />
          <rect
            x="112"
            y="34"
            width="26"
            height="34"
            rx="2"
            fill="#f5f6f0"
            stroke="#d2d5c9"
            strokeWidth="1.3"
          />
          <rect
            x="48"
            y="22"
            width="64"
            height="46"
            rx="3"
            fill="#ffffff"
            stroke="#b49a00"
            strokeWidth="1.5"
          />
          <rect
            x="56"
            y="27"
            width="48"
            height="10"
            rx="2"
            fill="#f6edd0"
            stroke="#b49a00"
            strokeWidth="1.3"
          />
          <rect x="70" y="43" width="20" height="25" rx="1.5" fill="#eff1e9" />
          <path
            d="M18 86L44 68H116L142 86"
            stroke="#b7baa8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <line
            x1="80"
            y1="73"
            x2="80"
            y2="88"
            stroke="#9c8500"
            strokeWidth="1.8"
            strokeDasharray="3 3"
            strokeLinecap="round"
          />
        </>
      )}
      {viewId === 'our-and-competitor-display' && (
        <>
          <rect
            x="24"
            y="20"
            width="50"
            height="64"
            rx="4"
            fill="#fffdf3"
            stroke="#b49a00"
            strokeWidth="1.6"
          />
          <line x1="28" y1="42" x2="70" y2="42" stroke="#d9c97e" strokeWidth="1.4" />
          <line x1="28" y1="64" x2="70" y2="64" stroke="#d9c97e" strokeWidth="1.4" />
          <rect x="31" y="27" width="10" height="12" rx="1.5" fill="#e6cf6b" />
          <rect x="44" y="27" width="10" height="12" rx="1.5" fill="#e6cf6b" />
          <rect x="57" y="27" width="10" height="12" rx="1.5" fill="#e6cf6b" />
          <rect x="31" y="49" width="10" height="12" rx="1.5" fill="#e6cf6b" />
          <rect x="44" y="49" width="10" height="12" rx="1.5" fill="#e6cf6b" />
          <rect x="57" y="49" width="10" height="12" rx="1.5" fill="#e6cf6b" />
          <rect
            x="86"
            y="20"
            width="50"
            height="64"
            rx="4"
            fill="#ffffff"
            stroke="#c7cabd"
            strokeWidth="1.5"
          />
          <line x1="90" y1="42" x2="132" y2="42" stroke="#d6d9ce" strokeWidth="1.4" />
          <line x1="90" y1="64" x2="132" y2="64" stroke="#d6d9ce" strokeWidth="1.4" />
          <rect x="93" y="27" width="10" height="12" rx="1.5" fill="#e5e7de" />
          <rect x="106" y="27" width="10" height="12" rx="1.5" fill="#e5e7de" />
          <rect x="119" y="27" width="10" height="12" rx="1.5" fill="#e5e7de" />
          <rect x="93" y="49" width="10" height="12" rx="1.5" fill="#e5e7de" />
          <rect x="106" y="49" width="10" height="12" rx="1.5" fill="#e5e7de" />
          <rect x="119" y="49" width="10" height="12" rx="1.5" fill="#e5e7de" />
        </>
      )}
      {viewId === 'general-display' && (
        <>
          <rect
            x="32"
            y="18"
            width="96"
            height="68"
            rx="4"
            fill="#ffffff"
            stroke="#c7cabd"
            strokeWidth="1.5"
          />
          <line x1="36" y1="41" x2="124" y2="41" stroke="#d5d8cc" strokeWidth="1.6" />
          <line x1="36" y1="63" x2="124" y2="63" stroke="#d5d8cc" strokeWidth="1.6" />
          <rect x="42" y="25" width="14" height="13" rx="2" fill="#f3ebc4" stroke="#b49a00" strokeWidth="1.2" />
          <rect x="62" y="25" width="14" height="13" rx="2" fill="#eceee5" />
          <rect x="82" y="25" width="14" height="13" rx="2" fill="#eceee5" />
          <rect x="102" y="25" width="14" height="13" rx="2" fill="#f3ebc4" stroke="#b49a00" strokeWidth="1.2" />
          <rect x="42" y="47" width="14" height="13" rx="2" fill="#eceee5" />
          <rect x="62" y="47" width="14" height="13" rx="2" fill="#f3ebc4" stroke="#b49a00" strokeWidth="1.2" />
          <rect x="82" y="47" width="14" height="13" rx="2" fill="#eceee5" />
          <rect x="102" y="47" width="14" height="13" rx="2" fill="#eceee5" />
        </>
      )}
      {viewId === 'warehouse' && (
        <>
          <path
            d="M26 42L80 18L134 42V84H26V42Z"
            fill="#ffffff"
            stroke="#c7cabd"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect
            x="40"
            y="46"
            width="80"
            height="38"
            rx="2"
            fill="#faf9f4"
            stroke="#d4d6ca"
            strokeWidth="1.3"
          />
          <rect
            x="48"
            y="64"
            width="20"
            height="16"
            rx="2"
            fill="#f4ebc1"
            stroke="#b49a00"
            strokeWidth="1.4"
          />
          <rect
            x="70"
            y="64"
            width="20"
            height="16"
            rx="2"
            fill="#f4ebc1"
            stroke="#b49a00"
            strokeWidth="1.4"
          />
          <rect
            x="59"
            y="48"
            width="20"
            height="16"
            rx="2"
            fill="#fff8dc"
            stroke="#b49a00"
            strokeWidth="1.4"
          />
          <rect
            x="92"
            y="58"
            width="20"
            height="22"
            rx="2"
            fill="#eceee5"
            stroke="#b7baa8"
            strokeWidth="1.3"
          />
        </>
      )}
      {viewId === 'additional-other' && (
        <>
          <rect
            x="40"
            y="24"
            width="80"
            height="58"
            rx="6"
            fill="#ffffff"
            stroke="#c7cabd"
            strokeWidth="1.5"
          />
          <circle
            cx="60"
            cy="42"
            r="6"
            fill="#f6edd0"
            stroke="#b49a00"
            strokeWidth="1.4"
          />
          <path
            d="M46 74L68 54L84 68L98 56L114 74H46Z"
            fill="#f1f2ea"
            stroke="#b7baa8"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <circle
            cx="114"
            cy="28"
            r="11"
            fill="#fff8dc"
            stroke="#b49a00"
            strokeWidth="1.5"
          />
          <path
            d="M114 23V33M109 28H119"
            stroke="#8e7800"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

function PhotoGuideFloorPlan({ storeName }: { storeName: string }) {
  const cameras: Array<{
    num: string;
    id: PhotoInstructionV2Id;
    bx: number;
    by: number;
    camX: number;
    camY: number;
    rays: string[];
  }> = [
      {
        num: '1',
        id: 'storefront-front',
        bx: 170,
        by: 135,
        camX: 170,
        camY: 147,
        rays: ['M170 126 L116 108', 'M170 126 L224 108', 'M170 126 L170 108'],
      },
      {
        num: '2',
        id: 'storefront-surroundings',
        bx: 310,
        by: 137,
        camX: 310,
        camY: 122,
        rays: ['M301 130 L232 108', 'M301 135 L194 135'],
      },
      {
        num: '3',
        id: 'our-and-competitor-display',
        bx: 170,
        by: 105,
        camX: 170,
        camY: 91,
        rays: ['M170 86 L151 64', 'M170 86 L189 64'],
      },
      {
        num: '4',
        id: 'general-display',
        bx: 132,
        by: 81,
        camX: 132,
        camY: 67,
        rays: ['M141 81 L209 62', 'M141 81 L209 92'],
      },
    ];

  return (
    <div className="se-photo-guide-overview">
      <svg
        viewBox="0 0 340 194"
        className="se-photo-guide-map-svg"
        aria-label="Outlet photo angle layout guide (1 to 4)"
      >
        <text
          x="170"
          y="15"
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="#22261e"
          lang="km"
        >
          {storeName || 'ហាងលក់ទំនិញ'}
        </text>

        {/* Left neighbor building */}
        <rect
          x="22"
          y="24"
          width="86"
          height="84"
          rx="2"
          fill="#ffffff"
          stroke="#b9bcb2"
          strokeWidth="1.2"
        />

        {/* Target outlet building */}
        <rect
          x="116"
          y="24"
          width="108"
          height="84"
          rx="2"
          fill="#f6fbff"
          stroke="#139ce0"
          strokeWidth="2.8"
        />

        {/* Display shelves inside center outlet */}
        <rect
          x="152"
          y="55"
          width="36"
          height="7"
          rx="1.5"
          fill="#e2eff8"
          stroke="#8fb8d4"
          strokeWidth="0.9"
        />
        <rect
          x="211"
          y="58"
          width="8"
          height="36"
          rx="1.5"
          fill="#e2eff8"
          stroke="#8fb8d4"
          strokeWidth="0.9"
        />

        {/* Right neighbor building */}
        <rect
          x="232"
          y="24"
          width="86"
          height="84"
          rx="2"
          fill="#ffffff"
          stroke="#b9bcb2"
          strokeWidth="1.2"
        />

        {/* Road / Street */}
        <rect x="16" y="156" width="308" height="30" fill="#f7f7f2" />
        <line
          x1="16"
          y1="156"
          x2="324"
          y2="156"
          stroke="#6d7068"
          strokeWidth="1.6"
        />
        <line
          x1="16"
          y1="186"
          x2="324"
          y2="186"
          stroke="#6d7068"
          strokeWidth="1.6"
        />
        <text
          x="170"
          y="175"
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="600"
          fill="#2c3026"
          lang="km"
        >
          ផ្លូវ
        </text>

        {/* Camera angle rays */}
        {cameras.map((cam) => (
          <g key={`${cam.id}-rays`}>
            {cam.rays.map((d) => (
              <path
                key={d}
                d={d}
                fill="none"
                stroke="#7b7ee0"
                strokeWidth="1.15"
                strokeDasharray="2.2 2.2"
              />
            ))}
          </g>
        ))}

        {/* Numbered camera badges */}
        {cameras.map((cam) => (
          <g key={cam.id}>
            {/* Mini camera glyph */}
            <g transform={`translate(${cam.camX - 7}, ${cam.camY - 5})`}>
              <rect
                x="0"
                y="2"
                width="14"
                height="9"
                rx="2"
                fill="#ffffff"
                stroke="#23598a"
                strokeWidth="1.1"
              />
              <path
                d="M4 2L5.2 0.3H8.8L10 2"
                fill="#ffffff"
                stroke="#23598a"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              <circle cx="7" cy="6.5" r="2.2" fill="#23598a" />
            </g>
            {/* Number square */}
            <rect
              x={cam.bx - 7.5}
              y={cam.by - 7.5}
              width="15"
              height="15"
              rx="2.5"
              fill="#ffffff"
              stroke="#6b6f6a"
              strokeWidth="1.6"
            />
            <text
              x={cam.bx}
              y={cam.by + 3.5}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#262922"
            >
              {cam.num}
            </text>
          </g>
        ))}
      </svg>
    </div>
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
  const { addPhotoVersion } = useSettings();
  const isV2 = addPhotoVersion === 'v2';
  const photoInstructions: readonly PhotoInstructionItem[] = isV2
    ? PHOTO_INSTRUCTIONS_V2
    : PHOTO_INSTRUCTIONS_V1;
  const photosInput = useRef<HTMLInputElement>(null);
  const filesInput = useRef<HTMLInputElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const pendingInstructionRef = useRef<string | null>(null);
  const [instructionPageOpen, setInstructionPageOpen] = useState(false);
  const [selectedGuidePhotoByView, setSelectedGuidePhotoByView] = useState<
    Partial<Record<PhotoInstructionId, string>>
  >({});
  const [openTooltipViewId, setOpenTooltipViewId] =
    useState<PhotoInstructionId | null>(null);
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
  const getGuidePhotosForView = (item: PhotoInstructionItem) => {
    const uploaded = photos
      .filter(
        (photo) =>
          photo.name === item.label || photo.name.startsWith(`${item.label} (`),
      )
      .map((photo) => ({ ...photo, isSyncedProfile: false }));
    if (isV2 && item.id === 'storefront-front' && profilePhoto) {
      return [
        {
          id: 'profile-photo',
          name: `${item.label} (Profile)`,
          url: profilePhoto,
          isSyncedProfile: true,
        },
        ...uploaded,
      ];
    }
    return uploaded;
  };
  const capturedAngleCount = photoInstructions.filter(
    (item) => getGuidePhotosForView(item).length > 0,
  ).length;
  const openInstructionChooser = () => {
    if (busy) return;
    setOpenTooltipViewId(null);
    setInstructionPageOpen(true);
  };
  const chooseInstruction = (label: string) => {
    setOpenTooltipViewId(null);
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
        const matchedInstruction = photoInstructions.find(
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
          {(summary ? photoItems.slice(0, isV2 ? 6 : 4) : photoItems).map((photo) => (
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
          className={`se-photo-guide-page ${isV2 ? 'is-v2' : ''}`}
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
                {capturedAngleCount}/{photoInstructions.length}
              </span>
            </div>
          </header>
          <div className="se-photo-guide-body">
            {isV2 && <PhotoGuideFloorPlan storeName={customerName} />}
            <div className="se-photo-guide-grid">
              {photoInstructions.map((item, index) => {
                const matchingPhotos = getGuidePhotosForView(item);
                const latestPhoto =
                  matchingPhotos.find(
                    (photo) => photo.id === selectedGuidePhotoByView[item.id],
                  ) || matchingPhotos[matchingPhotos.length - 1];
                const isTooltipOpen = isV2 && openTooltipViewId === item.id;
                const tooltipId = `${id}-tip-${item.id}`;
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
                            if (isTooltipOpen) {
                              setOpenTooltipViewId(null);
                              return;
                            }
                            setOpenTooltipViewId(null);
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
                        {isV2 && item.tip && (
                          <>
                            <button
                              type="button"
                              className={`se-photo-guide-info-btn ${isTooltipOpen ? 'is-open' : ''}`}
                              aria-label={`Photo info for ${item.label}`}
                              aria-expanded={isTooltipOpen}
                              aria-controls={tooltipId}
                              title={item.tip}
                              onClick={(event) => {
                                event.stopPropagation();
                                setOpenTooltipViewId((current) =>
                                  current === item.id ? null : item.id,
                                );
                              }}
                              onBlur={() =>
                                setOpenTooltipViewId((current) =>
                                  current === item.id ? null : current,
                                )
                              }
                            >
                              <Info size={15} strokeWidth={2.1} aria-hidden="true" />
                            </button>
                            {isTooltipOpen && (
                              <div
                                id={tooltipId}
                                role="tooltip"
                                className="se-photo-guide-tooltip"
                                lang="km"
                              >
                                {item.tip}
                              </div>
                            )}
                          </>
                        )}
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
                        <strong lang={isV2 ? 'km' : undefined}>
                          {isV2 && (
                            <span className="se-photo-guide-num">
                              {index + 1}
                            </span>
                          )}
                          {item.label}
                        </strong>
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
                    {latestPhoto && !latestPhoto.isSyncedProfile && (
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
