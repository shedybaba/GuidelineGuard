// Builds the Jira description (ADF) for a demo annotation task from tasks.json.
import { codeBlock, doc, heading, orderedList, bulletList, paragraph, strong } from '../../src/lib/adf.js';

function responseBlocks(blocks) {
  return blocks.map((block) => {
    if (block.p) return paragraph(block.p);
    if (block.ol) return orderedList(block.ol);
    if (block.ul) return bulletList(block.ul);
    if (block.code) return codeBlock(block.code, block.language);
    throw new Error(`Unknown response block: ${JSON.stringify(block)}`);
  });
}

export function buildTaskDescription(task) {
  const content = [
    heading(3, 'Input'),
    paragraph(strong('User prompt: '), task.prompt),
    paragraph(strong('Assistant response:')),
    ...responseBlocks(task.response),
    heading(3, 'Label'),
    paragraph(task.label),
  ];
  if (task.rationale) {
    content.push(heading(3, 'Rationale'), paragraph(task.rationale));
  }
  return doc(content);
}

export function buildTaskLabels(task) {
  return [`annotator-${task.annotator}`, `reviewer-${task.reviewer}`];
}

export function buildReviewerComment(task) {
  return task.reviewerNote ? doc(paragraph(task.reviewerNote)) : null;
}
