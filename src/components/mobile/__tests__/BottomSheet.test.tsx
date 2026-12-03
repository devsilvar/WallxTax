import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BottomSheet } from '../BottomSheet.tsx';
import Modal from '@/components/ui/Modal.tsx';

describe('BottomSheet', () => {
  it('renders nothing when closed', () => {
    render(
      <BottomSheet isOpen={false} onClose={vi.fn()} title='Filters'>
        <p>Sheet content</p>
      </BottomSheet>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders dialog, locks body scroll, and closes on backdrop, Escape, and Close button', () => {
    const onClose = vi.fn();
    render(
      <BottomSheet
        isOpen={true}
        onClose={onClose}
        title='Quick Actions'
        subtitle='Choose an action'
        footer={<button type='button'>Done</button>}
      >
        <p>Sheet body</p>
      </BottomSheet>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Quick Actions' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Choose an action')).toBeInTheDocument();
    expect(screen.getByText('Sheet body')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Close sheet' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);

    const backdrop = dialog.parentElement;
    if (!backdrop) throw new Error('Expected portal backdrop element');
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('closes when swiped down past threshold on header', () => {
    const onClose = vi.fn();
    render(
      <BottomSheet isOpen={true} onClose={onClose} title='Swipe Test'>
        <p>Body</p>
      </BottomSheet>,
    );

    const heading = screen.getByRole('heading', { name: 'Swipe Test' });
    const header = heading.closest('.border-b');
    if (!header) throw new Error('Expected drag header');

    fireEvent.touchStart(header, { touches: [{ clientY: 100 }] });
    fireEvent.touchEnd(header, { changedTouches: [{ clientY: 190 }] });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('supports opt-in mobileSheet bottom docking on Modal without altering default centered modals', () => {
    const { rerender } = render(
      <Modal isOpen={true} onClose={vi.fn()} title='Centered PIN'>
        <p>Default centered</p>
      </Modal>,
    );

    const defaultBackdrop = screen.getByRole('dialog').parentElement;
    expect(defaultBackdrop?.className).toContain('items-center');
    expect(defaultBackdrop?.className).not.toContain('items-end');

    rerender(
      <Modal
        isOpen={true}
        onClose={vi.fn()}
        title='Add Sale Sheet'
        mobileSheet={true}
      >
        <p>Docked sheet</p>
      </Modal>,
    );

    const sheetBackdrop = screen.getByRole('dialog').parentElement;
    expect(sheetBackdrop?.className).toContain('items-end');
    expect(sheetBackdrop?.className).toContain('sm:items-center');
  });
});
