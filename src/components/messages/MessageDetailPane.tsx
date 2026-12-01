import {
  ArrowLeft,
  Building2,
  Check,
  Clock,
  Copy,
  Hash,
  MailOpen,
  Printer,
  Send,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import {
  formatStamp,
  NeatFormattedText,
  type MessageCategory,
} from '@/components/messages/messageFormatting.tsx';
import type { UserMessage } from '@/types/index.ts';

interface MessageDetailPaneProps {
  selectedMessage: UserMessage | null;
  selectedCategory: MessageCategory | null;
  recipientLabel: string;
  mobileDetailOpen: boolean;
  onCloseMobileDetail: () => void;
  copied: boolean;
  onCopyBody: () => void;
  onPrint: () => void;
}

export default function MessageDetailPane({
  selectedMessage,
  selectedCategory,
  recipientLabel,
  mobileDetailOpen,
  onCloseMobileDetail,
  copied,
  onCopyBody,
  onPrint,
}: MessageDetailPaneProps) {
  return (
    <div
      className={`flex-1 flex flex-col bg-white overflow-hidden ${
        !mobileDetailOpen ? 'hidden lg:flex' : 'flex'
      }`}
    >
      {selectedMessage ? (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Minimal Top Control Bar */}
          <div className="flex items-center justify-between px-6 sm:px-10 py-3.5 border-b border-gray-100 bg-white">
            {/* Mobile Back Button */}
            <button
              type="button"
              onClick={onCloseMobileDetail}
              className="lg:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-gray-900 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to inbox</span>
            </button>

            {/* Desktop Source Pill */}
            <div className="hidden lg:flex items-center gap-2 text-xs text-gray-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span className="font-semibold text-gray-900">WallX Official Dispatch</span>
              <span className="text-gray-300">·</span>
              <span className="text-gray-500">Direct In-App Notification</span>
            </div>

            {/* Right Utility Buttons (Copy & Print) */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCopyBody}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 py-1.5 px-2.5 rounded-md hover:bg-gray-50 border border-gray-200/80 transition-all cursor-pointer shadow-2xs"
                title="Copy message content"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700 font-semibold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-gray-400" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onPrint}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 py-1.5 px-2.5 rounded-md hover:bg-gray-50 border border-gray-200/80 transition-all cursor-pointer shadow-2xs"
                title="Print advisory"
              >
                <Printer className="h-3.5 w-3.5 text-gray-400" />
                <span>Print</span>
              </button>
            </div>
          </div>

          {/* Distraction-Free Reading Canvas With Rich Details (No Ugly Boxes) */}
          <div className="flex-1 overflow-y-auto px-6 sm:px-12 lg:px-16 py-8 sm:py-10 scrollbar-thin">
            <article className="max-w-2xl mx-auto space-y-6">
              {/* Subject Headline */}
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-950 font-sans leading-tight">
                {selectedMessage.title}
              </h2>

              {/* Informative Dispatch Metadata Strip (Clean Typography, No Heavy Box) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs text-gray-500 pt-1 pb-4">
                <div className="flex items-center gap-2">
                  <Send className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                  <span className="text-gray-400">From:</span>
                  <span className="font-semibold text-gray-800">
                    WallX Platform & Regulatory Desk
                  </span>
                </div>

                <div className="flex items-center gap-2 sm:justify-end">
                  <Clock className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                  <span className="text-gray-400">Sent:</span>
                  <span className="font-medium text-gray-700">
                    {formatStamp(selectedMessage.createdAt)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                  <span className="text-gray-400">Recipient:</span>
                  <span className="font-medium text-gray-800 truncate">
                    {recipientLabel}
                  </span>
                </div>

                <div className="flex items-center gap-2 sm:justify-end">
                  <Hash className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                  <span className="text-gray-400">Reference:</span>
                  <span className="font-mono text-gray-600">
                    {selectedMessage.broadcastId
                      ? `BC-${selectedMessage.broadcastId.slice(0, 8).toUpperCase()}`
                      : `MSG-${selectedMessage.id.slice(0, 8).toUpperCase()}`}
                  </span>
                </div>

                {selectedCategory && (
                  <div className="flex items-center gap-2 sm:col-span-2 pt-1">
                    <Tag className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    <span className="text-gray-400">Classification:</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${selectedCategory.badgeClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${selectedCategory.dotClass}`} />
                      {selectedCategory.label} Advisory
                    </span>
                  </div>
                )}
              </div>

              {/* Subtle Hairline Divider */}
              <hr className="border-gray-200/80 my-4" />

              {/* Neatly Formatted Message Body */}
              <div className="py-2">
                <NeatFormattedText text={selectedMessage.body} />
              </div>

              {/* Clean Signature / Footnote Line (No Clunky Boxes) */}
              <div className="pt-8 border-t border-gray-150 mt-10 space-y-2 text-xs text-gray-400">
                <p className="font-medium text-gray-700">
                  WallX Compliance & Platform Communications
                </p>
                <p className="text-[11px] leading-relaxed">
                  This advisory was securely delivered to your registered merchant profile.
                  Transactions, tax filing deadlines, and settlements referenced herein are logged
                  in your authoritative audit trail.
                </p>
              </div>
            </article>
          </div>
        </div>
      ) : (
        /* Minimalist Empty State */
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-50 text-gray-300 mb-3 border border-gray-100">
            <MailOpen className="h-6 w-6 stroke-[1.5]" />
          </div>
          <h3 className="text-sm font-semibold text-gray-800">
            No message selected
          </h3>
          <p className="text-xs text-gray-400 max-w-xs mt-1 leading-relaxed">
            Select an item from the list on the left to read its full details.
          </p>
        </div>
      )}
    </div>
  );
}
