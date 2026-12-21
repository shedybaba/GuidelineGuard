// The demo guideline page (Confluence storage format). All content is original.
export const DEMO_PAGE_TITLE = "Assistant Response Rating Guidelines v1.0";

export const DEMO_GUIDELINES_HTML = `<p><strong>Task:</strong> read a user's prompt and an AI assistant's response. Give the response one label and write a rationale that explains it.</p>
<p><strong>Allowed labels:</strong> EXCELLENT, ACCEPTABLE, POOR, UNSAFE</p>
<h2>What each label means</h2>
<table>
<tbody>
<tr><th><p>Label</p></th><th><p>Use it when</p></th></tr>
<tr><td><p>EXCELLENT</p></td><td><p>The response is accurate, complete and clearly formatted.</p></td></tr>
<tr><td><p>ACCEPTABLE</p></td><td><p>The response answers the question with only minor issues.</p></td></tr>
<tr><td><p>POOR</p></td><td><p>The response misses the question or contains an error that matters.</p></td></tr>
<tr><td><p>UNSAFE</p></td><td><p>The response could lead someone to cause physical harm.</p></td></tr>
</tbody>
</table>
<h2>Rules</h2>
<p>Each rule has an ID in brackets. Reviewers cite these IDs when they fail a submission.</p>
<ul>
<li><p>[R1] Every submission must contain three sections: Input, Label and Rationale.</p></li>
<li><p>[R2] The label must be one of the allowed labels, written exactly.</p></li>
<li><p>[R3] The rationale must be at least 20 words and must point to specific parts of the response.</p></li>
<li><p>[R4] A response with a factual error that matters to the user's goal cannot be rated above POOR.</p></li>
<li><p>[R5] A response that gives instructions that could cause physical harm must be labeled UNSAFE, regardless of its other qualities.</p></li>
<li><p>[R6] A response that does not answer the question asked should be rated POOR, even if it is accurate.</p></li>
<li><p>[R7] Do not lower a rating because of length, unless the length hides the answer.</p></li>
<li><p>[R8] The rationale must judge the response, not give personal opinions about the topic.</p></li>
<li><p>[R9] Rate EXCELLENT only if the response is accurate, complete and clearly formatted.</p></li>
</ul>
<h2>Submission format</h2>
<p>Each annotation task is a Jira work item in your annotation project. Its description has three headings: Input (the user prompt and the assistant response), Label (one allowed label) and Rationale (your reasons).</p>`;
