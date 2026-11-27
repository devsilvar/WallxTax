import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MarkdownEditor from '../MarkdownEditor';

/**
 * MarkdownEditor Component Tests
 *
 * Tests the WYSIWYG markdown editor used in product creation (/inventory).
 * Covers toolbar functionality, preview mode, character counting, and validation.
 *
 * Related: WYSIWYG-EDITOR-IMPLEMENTATION.md, PHASE3-RICH-TEXT-COMPLETE.md
 */
describe('MarkdownEditor', () => {
  const mockOnChange = vi.fn();

  afterEach(() => {
    mockOnChange.mockClear();
  });

  describe('1. Basic Rendering', () => {
    test('renders textarea with correct placeholder', () => {
      render(
        <MarkdownEditor
          value=""
          onChange={mockOnChange}
          placeholder="Enter description..."
        />
      );

      const textarea = screen.getByPlaceholderText('Enter description...');
      expect(textarea).toBeInTheDocument();
    });

    test('displays toolbar with all buttons', () => {
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      // Check for toolbar buttons by their titles
      expect(screen.getByTitle('Bold (Ctrl+B)')).toBeInTheDocument();
      expect(screen.getByTitle('Italic (Ctrl+I)')).toBeInTheDocument();
      expect(screen.getByTitle('Bullet List')).toBeInTheDocument();
      expect(screen.getByTitle('Numbered List')).toBeInTheDocument();
      expect(screen.getByTitle('Insert Link')).toBeInTheDocument();
      expect(screen.getByTitle('Inline Code')).toBeInTheDocument();
      expect(screen.getByTitle('Blockquote')).toBeInTheDocument();
    });

    test('shows character count', () => {
      render(
        <MarkdownEditor
          value="Hello"
          onChange={mockOnChange}
          minLength={10}
        />
      );

      expect(screen.getByText(/5\/10 characters/i)).toBeInTheDocument();
    });

    test('applies custom rows prop', () => {
      render(
        <MarkdownEditor
          value=""
          onChange={mockOnChange}
          rows={8}
        />
      );

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveAttribute('rows', '8');
    });
  });

  describe('2. Toolbar Functionality', () => {
    test('bold button inserts ** markdown', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const boldButton = screen.getByTitle('Bold (Ctrl+B)');
      await user.click(boldButton);

      expect(mockOnChange).toHaveBeenCalledWith('**bold text**');
    });

    test('italic button inserts * markdown', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const italicButton = screen.getByTitle('Italic (Ctrl+I)');
      await user.click(italicButton);

      expect(mockOnChange).toHaveBeenCalledWith('*italic text*');
    });

    test('link button inserts []() markdown', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const linkButton = screen.getByTitle('Insert Link');
      await user.click(linkButton);

      expect(mockOnChange).toHaveBeenCalledWith('[link text](https://example.com)');
    });

    test('code button inserts ` markdown', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const codeButton = screen.getByTitle('Inline Code');
      await user.click(codeButton);

      expect(mockOnChange).toHaveBeenCalledWith('`code`');
    });

    test('list button inserts - markdown', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const listButton = screen.getByTitle('Bullet List');
      await user.click(listButton);

      expect(mockOnChange).toHaveBeenCalledWith('- ');
    });

    test('ordered list button inserts 1. markdown', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const orderedListButton = screen.getByTitle('Numbered List');
      await user.click(orderedListButton);

      expect(mockOnChange).toHaveBeenCalledWith('1. ');
    });

    test('quote button inserts > markdown', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const quoteButton = screen.getByTitle('Blockquote');
      await user.click(quoteButton);

      expect(mockOnChange).toHaveBeenCalledWith('> ');
    });
  });

  describe('3. Text Selection & Wrapping', () => {
    test('bold wraps selected text', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="important" onChange={mockOnChange} />);

      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
      
      // Select "important"
      textarea.setSelectionRange(0, 9);
      
      const boldButton = screen.getByTitle('Bold (Ctrl+B)');
      await user.click(boldButton);

      expect(mockOnChange).toHaveBeenCalledWith('**important**');
    });

    test('link wraps selected text', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="click here" onChange={mockOnChange} />);

      const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
      textarea.setSelectionRange(0, 10);
      
      const linkButton = screen.getByTitle('Insert Link');
      await user.click(linkButton);

      expect(mockOnChange).toHaveBeenCalledWith('[click here](https://example.com)');
    });
  });

  describe('4. Preview Mode', () => {
    test('toggles between edit and preview mode', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="**bold** and *italic*" onChange={mockOnChange} />);

      // Initially in edit mode
      expect(screen.getByRole('textbox')).toBeInTheDocument();

      // Click preview button
      const previewButton = screen.getByText('Preview');
      await user.click(previewButton);

      // Should show preview, hide textarea
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(screen.getByText(/bold and/i)).toBeInTheDocument();

      // Click edit button
      const editButton = screen.getByText('Edit');
      await user.click(editButton);

      // Should show textarea again
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    test('preview renders bold text', () => {
      render(<MarkdownEditor value="**bold text**" onChange={mockOnChange} />);

      const previewButton = screen.getByText('Preview');
      fireEvent.click(previewButton);

      const preview = screen.getByText('bold text');
      expect(preview.tagName).toBe('STRONG');
    });

    test('preview renders italic text', () => {
      render(<MarkdownEditor value="*italic text*" onChange={mockOnChange} />);

      const previewButton = screen.getByText('Preview');
      fireEvent.click(previewButton);

      const preview = screen.getByText('italic text');
      expect(preview.tagName).toBe('EM');
    });

    test('preview renders links', () => {
      render(<MarkdownEditor value="[Visit](https://example.com)" onChange={mockOnChange} />);

      const previewButton = screen.getByText('Preview');
      fireEvent.click(previewButton);

      const link = screen.getByText('Visit');
      expect(link.tagName).toBe('A');
      expect(link).toHaveAttribute('href', 'https://example.com');
      expect(link).toHaveAttribute('target', '_blank');
    });

    test('preview shows placeholder when empty', () => {
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const previewButton = screen.getByText('Preview');
      fireEvent.click(previewButton);

      expect(screen.getByText('Preview will appear here...')).toBeInTheDocument();
    });
  });

  describe('5. Help Panel', () => {
    test('toggles help panel', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      // Help hidden initially
      expect(screen.queryByText('Markdown Quick Reference:')).not.toBeInTheDocument();

      // Click help button
      const helpButton = screen.getByTitle('Markdown Help');
      await user.click(helpButton);

      // Help shown
      expect(screen.getByText('Markdown Quick Reference:')).toBeInTheDocument();
      expect(screen.getByText(/\*\*bold\*\*/i)).toBeInTheDocument();

      // Click again to hide
      await user.click(helpButton);

      // Help hidden
      expect(screen.queryByText('Markdown Quick Reference:')).not.toBeInTheDocument();
    });
  });

  describe('6. Character Counting', () => {
    test('shows current character count', () => {
      render(
        <MarkdownEditor
          value="Hello World"
          onChange={mockOnChange}
          minLength={10}
        />
      );

      expect(screen.getByText(/11\/10 characters/i)).toBeInTheDocument();
    });

    test('highlights when minimum reached', () => {
      const { rerender } = render(
        <MarkdownEditor
          value="Short"
          onChange={mockOnChange}
          minLength={10}
        />
      );

      // Below minimum - gray text
      let charCount = screen.getByText(/5\/10 characters/i);
      expect(charCount).toHaveClass('text-gray-400');

      // Reach minimum - green text
      rerender(
        <MarkdownEditor
          value="This is long enough"
          onChange={mockOnChange}
          minLength={10}
        />
      );

      charCount = screen.getByText(/19\/10 characters/i);
      expect(charCount).toHaveClass('text-emerald-600');
    });

    test('shows full points message at 120+ characters', () => {
      const longText = 'a'.repeat(120);
      
      render(
        <MarkdownEditor
          value={longText}
          onChange={mockOnChange}
          minLength={120}
        />
      );

      expect(screen.getByText(/✓ Full 25 points for description!/i)).toBeInTheDocument();
    });

    test('shows remaining characters needed', () => {
      render(
        <MarkdownEditor
          value="Short"
          onChange={mockOnChange}
          minLength={20}
        />
      );

      expect(screen.getByText(/15 more characters needed/i)).toBeInTheDocument();
    });
  });

  describe('7. Text Input Handling', () => {
    test('calls onChange when typing', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const textarea = screen.getByRole('textbox');
      await user.type(textarea, 'Hello');

      expect(mockOnChange).toHaveBeenCalled();
    });

    test('preserves existing text when inserting markdown', async () => {
      const user = userEvent.setup();
      
      render(<MarkdownEditor value="Existing text" onChange={mockOnChange} />);

      const boldButton = screen.getByTitle('Bold (Ctrl+B)');
      await user.click(boldButton);

      expect(mockOnChange).toHaveBeenCalledWith(expect.stringContaining('Existing text'));
    });
  });

  describe('8. Edge Cases', () => {
    test('handles very long text', () => {
      const longText = 'a'.repeat(5000);
      
      render(<MarkdownEditor value={longText} onChange={mockOnChange} />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveValue(longText);
    });

    test('handles special characters', () => {
      const specialText = '!@#$%^&*()_+-=[]{}|;:\'",.<>?/~`';
      
      render(<MarkdownEditor value={specialText} onChange={mockOnChange} />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveValue(specialText);
    });

    test('handles unicode characters', () => {
      const unicodeText = '你好世界 🎉 مرحبا';
      
      render(<MarkdownEditor value={unicodeText} onChange={mockOnChange} />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveValue(unicodeText);
    });

    test('handles empty string', () => {
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toHaveValue('');
    });

    test('handles undefined value gracefully', () => {
      // @ts-expect-error Testing invalid input
      render(<MarkdownEditor value={undefined} onChange={mockOnChange} />);

      // Should not crash
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });
  });

  describe('9. Accessibility', () => {
    test('textarea has accessible role', () => {
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const textarea = screen.getByRole('textbox');
      expect(textarea).toBeInTheDocument();
    });

    test('buttons have descriptive titles', () => {
      render(<MarkdownEditor value="" onChange={mockOnChange} />);

      const buttons = screen.getAllByRole('button');
      
      buttons.forEach((button) => {
        // Each button should have either title or text content
        expect(
          button.getAttribute('title') || button.textContent
        ).toBeTruthy();
      });
    });

    test('preview button shows current state', () => {
      const { rerender } = render(
        <MarkdownEditor value="" onChange={mockOnChange} />
      );

      expect(screen.getByText('Preview')).toBeInTheDocument();

      // Click to toggle
      fireEvent.click(screen.getByText('Preview'));

      expect(screen.getByText('Edit')).toBeInTheDocument();
    });
  });

  describe('10. Integration Scenarios', () => {
    test('complete workflow: type → format → preview', async () => {
      const user = userEvent.setup();
      
      const { rerender } = render(
        <MarkdownEditor value="" onChange={mockOnChange} />
      );

      // Type text
      const textarea = screen.getByRole('textbox');
      await user.type(textarea, 'Product description');

      // Format as bold
      const boldButton = screen.getByTitle('Bold (Ctrl+B)');
      await user.click(boldButton);

      // Preview
      rerender(
        <MarkdownEditor 
          value={mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0]}
          onChange={mockOnChange}
        />
      );

      const previewButton = screen.getByText('Preview');
      await user.click(previewButton);

      // Verify preview shows formatted text
      expect(screen.getByText(/Product description/i)).toBeInTheDocument();
    });

    test('character count updates as user types', async () => {
      const user = userEvent.setup();
      
      const { rerender } = render(
        <MarkdownEditor value="" onChange={mockOnChange} minLength={10} />
      );

      expect(screen.getByText(/0\/10 characters/i)).toBeInTheDocument();

      const textarea = screen.getByRole('textbox');
      await user.type(textarea, 'Hello');

      rerender(
        <MarkdownEditor value="Hello" onChange={mockOnChange} minLength={10} />
      );

      expect(screen.getByText(/5\/10 characters/i)).toBeInTheDocument();
    });
  });
});
