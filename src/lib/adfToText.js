// Converts Atlassian Document Format (ADF) to plain text, one block per line.

const BLOCK_JOIN = '\n';

function inlineText(node) {
  if (!node) return '';
  switch (node.type) {
    case 'text':
      return node.text || '';
    case 'hardBreak':
      return '\n';
    case 'mention':
      return node.attrs?.text || '';
    case 'emoji':
      return node.attrs?.text || node.attrs?.shortName || '';
    case 'inlineCard':
      return node.attrs?.url || '';
    case 'date':
      return node.attrs?.timestamp
        ? new Date(Number(node.attrs.timestamp)).toISOString().slice(0, 10)
        : '';
    case 'status':
      return node.attrs?.text || '';
    default:
      return Array.isArray(node.content) ? node.content.map(inlineText).join('') : '';
  }
}

function blockLines(node, listPrefix = '') {
  if (!node) return [];
  switch (node.type) {
    case 'doc':
    case 'blockquote':
    case 'panel':
    case 'expand':
    case 'nestedExpand':
    case 'layoutSection':
    case 'layoutColumn':
      return (node.content || []).flatMap((child) => blockLines(child));
    case 'paragraph':
    case 'heading': {
      const text = (node.content || []).map(inlineText).join('');
      return text.split('\n');
    }
    case 'codeBlock': {
      const text = (node.content || []).map(inlineText).join('');
      return text.split('\n');
    }
    case 'bulletList':
    case 'orderedList': {
      const start = node.attrs?.order || 1;
      return (node.content || []).flatMap((item, i) => {
        const prefix = node.type === 'orderedList' ? `${start + i}. ` : '- ';
        return blockLines(item, prefix);
      });
    }
    case 'listItem': {
      const lines = (node.content || []).flatMap((child) => blockLines(child));
      if (lines.length === 0) return [];
      return [listPrefix + lines[0], ...lines.slice(1)];
    }
    case 'table':
      return (node.content || []).flatMap((row) => blockLines(row));
    case 'tableRow': {
      const cells = (node.content || []).map((cell) =>
        (cell.content || []).flatMap((child) => blockLines(child)).join(' '),
      );
      return [cells.join(' | ')];
    }
    case 'rule':
      return [];
    default:
      if (Array.isArray(node.content)) {
        return node.content.flatMap((child) => blockLines(child));
      }
      return [inlineText(node)];
  }
}

export function adfToText(adf) {
  if (adf == null) return '';
  if (typeof adf === 'string') return adf;
  return blockLines(adf).join(BLOCK_JOIN).replace(/\n{3,}/g, '\n\n').trim();
}
