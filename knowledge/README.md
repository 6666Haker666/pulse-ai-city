# PULSE local knowledge layer

This first browser-side knowledge layer is intentionally small and transparent.

## What it does
- Searches Russian Wikipedia through its public MediaWiki API when the owner submits a query.
- Displays article titles, extracts, and source links.
- Saves selected extracts in browser localStorage (up to 100 articles).
- Stores owner notes in browser localStorage and adds relevant saved extracts to the local model prompt.
- Lets the owner save reviewed question/answer examples and export them as JSONL for the existing training pipeline.

## What it does not do
- It does not crawl the whole internet or run in the background.
- It does not sync data to Supabase or other devices.
- It does not change model weights or train the model in the browser.
- It does not verify the truth of every web source. Treat retrieved material as untrusted context and check citations.
- It does not make the 0.5B model more capable than its architecture allows.

## Privacy and storage
The knowledge base, memory, and reviewed examples are stored in localStorage in the current browser profile. Clearing site data or changing browsers can remove or hide them. Do not store passwords, API keys, or sensitive personal information here.

## Next engineering stages
1. Add additional reliable source adapters and domain allowlists.
2. Add deduplication, source timestamps, and owner review before saving.
3. Move approved knowledge and memory to an authenticated database for cross-device sync.
4. Add a server-side retrieval endpoint only after access control and quotas are implemented.
5. Connect reviewed JSONL to a separate training job, evaluate a candidate checkpoint, and require owner approval before promotion.
