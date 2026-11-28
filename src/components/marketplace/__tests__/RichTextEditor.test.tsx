import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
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
});
