import { describe, expect, it, vi } from 'vitest';
import { useLayoutEffect, useRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { RichTextEditor } from '@/components/marketplace/RichTextEditor.tsx';

describe('RichTextEditor', () => {
  it('renders formatting toolbar buttons and plain-text quality count', () => {
    render(
      <RichTextEditor
        value='<p>Handcrafted full-grain bag with sturdy brass zippers.</p>'
        onChange={vi.fn()}
        minLength={120}
      />
    );

    expect(screen.getByRole('button', { name: 'Bold' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Italic' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Underline' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Heading 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bullet list' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Insert or edit link' })).toBeInTheDocument();
    expect(screen.getByText(/53 \/ 120 chars/)).toBeInTheDocument();
  });

  it('sanitizes dangerous scripts and event handlers in Preview mode', () => {
    render(
      <RichTextEditor
        value='<h2>Craft</h2><p>Durable <strong>cotton</strong></p><script>window.__xss=true</script><img src=x onerror="alert(1)" />'
        onChange={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));

    expect(screen.getByText('Craft').tagName).toBe('H2');
    expect(screen.getByText('cotton').tagName).toBe('STRONG');
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('img')).toBeNull();
  });

  it('shows empty preview hint when value is blank and syncs external reset', () => {
    const { rerender } = render(
      <RichTextEditor value='<p>Initial product description copy.</p>' onChange={vi.fn()} />
    );

    expect(screen.getByText(/Initial product description copy/)).toBeInTheDocument();

    rerender(<RichTextEditor value='' onChange={vi.fn()} placeholder='Type here...' />);
    expect(screen.getByText('Type here...')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));
    expect(screen.getByText(/Nothing to preview yet/i)).toBeInTheDocument();
  });

  it('validates link URL inside inline link popover without window.prompt', () => {
    const onChange = vi.fn();
    render(<RichTextEditor value='<p>Visit store</p>' onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Insert or edit link' }));
    const linkInput = screen.getByLabelText('Link URL');

    fireEvent.change(linkInput, { target: { value: 'javascript:alert(1)' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(screen.getByText(/Only http:\/\/ and https:\/\/ URLs are allowed/i)).toBeInTheDocument();
  });

  it('tracks readable length up to 4000 chars separately from TipTap HTML storage overhead', () => {
    const linkParagraph =
      '<p><a href="https://example.com/item" target="_blank" rel="noopener noreferrer nofollow">View spec</a> details.</p>';
    const richOver6000Html = linkParagraph.repeat(55); // readable < 4000, HTML > 6000
    expect(richOver6000Html.length).toBeGreaterThan(6000);

    const { rerender } = render(
      <RichTextEditor value={richOver6000Html} onChange={vi.fn()} />
    );

    expect(screen.queryByText(/limit exceeded/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/formatted chars/i)).not.toBeInTheDocument();

    const overPlainLimit = `<p>${'x'.repeat(4005)}</p>`;
    rerender(<RichTextEditor value={overPlainLimit} onChange={vi.fn()} />);

    expect(screen.getByText(/4005 \/ 4000 chars \(limit exceeded\)/i)).toBeInTheDocument();

    rerender(<RichTextEditor value='<p>Hi</p>' onChange={vi.fn()} />);
    expect(screen.getByText(/2 \/ 120 chars \(10\+ required; 120\+ recommended\)/i)).toBeInTheDocument();
  });

  it('recovers when TipTap publishes an editor instance that has already been destroyed', async () => {
    const { container, rerender } = render(
      <RichTextEditor value='<p>First description.</p>' onChange={vi.fn()} />
    );

    // TipTap attaches the live instance to its DOM node. Destroying it while the
    // component still holds the reference reproduces the lazy/Suspense and
    // StrictMode remount race: destroy() nulls `schema` while `state` keeps the
    // last document, so getText() threw "Cannot read properties of null
    // (reading 'nodes')" from the value-sync effect.
    const editorDom = container.querySelector('.ProseMirror') as unknown as {
      editor?: { destroy: () => void };
    };
    expect(editorDom.editor).toBeDefined();

    act(() => {
      editorDom.editor!.destroy();
    });

    expect(() =>
      rerender(<RichTextEditor value='<p>Second description.</p>' onChange={vi.fn()} />)
    ).not.toThrow();

    // Recovery matters as much as not throwing: the editor has to come back
    // usable, otherwise the description box stays dead until a manual reload.
    expect(await screen.findByText(/Second description/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bold' })).toBeEnabled();
  });

  it('never reads an editor destroyed between render and effects', async () => {
    // Parent layout effects run after the child's layout effects but before its
    // passive effects, so this kills the instance inside the exact window that
    // a render-time-only `isDestroyed` check cannot see.
    function Harness() {
      const hostRef = useRef<HTMLDivElement>(null);
      useLayoutEffect(() => {
        const instance = hostRef.current?.querySelector('.ProseMirror') as
          | (HTMLElement & { editor?: { destroy: () => void } })
          | null;
        instance?.editor?.destroy();
      }, []);
      return (
        <div ref={hostRef}>
          <RichTextEditor value='<p>Destroyed mid-mount.</p>' onChange={vi.fn()} />
        </div>
      );
    }

    expect(() => render(<Harness />)).not.toThrow();
    expect(await screen.findByText(/Destroyed mid-mount/)).toBeInTheDocument();
  });
});
