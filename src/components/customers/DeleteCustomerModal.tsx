import { AlertCircle } from 'lucide-react';
import Modal from '@/components/ui/Modal.tsx';
import Button from '@/components/ui/Button.tsx';

interface DeleteCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerName: string;
  isDeleting: boolean;
  onConfirm: () => void;
}

export default function DeleteCustomerModal({
  isOpen,
  onClose,
  customerName,
  isDeleting,
  onConfirm,
}: DeleteCustomerModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delete Customer Profile"
      icon={<AlertCircle className="h-5 w-5 text-rose-600" />}
      size="sm"
      footer={
        <div className="flex items-center justify-end space-x-3 w-full">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} isLoading={isDeleting}>
            Confirm Delete
          </Button>
        </div>
      }
    >
      <p className="text-sm text-gray-600">
        Are you sure you want to permanently delete{' '}
        <strong className="text-gray-900">{customerName}</strong>?
      </p>
      <p className="text-xs text-gray-400 mt-2">
        This operation is only allowed for customers with zero sales, invoice, or credit history.
      </p>
    </Modal>
  );
}
