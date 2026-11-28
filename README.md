# DocuScope — React PDF analyzer UI

A React + Vite frontend for the Spring Boot PDF analyzer in this repository. It provides PDF upload, document-aware questions, answer citations, suggested prompts, and responsive layouts for desktop and mobile.

## Run locally

```bash
npm install
npm run dev
```

Vite serves the frontend on port `5173` and proxies `/api` requests to the Spring Boot backend at `http://127.0.0.1:8080` by default. Start the backend separately, then upload a PDF in the browser.

To proxy to a backend on another host or port:

```bash
API_PROXY_TARGET=http://localhost:8081 npm run dev
```

## API integration

- `POST /api/pdf/upload` — multipart form field `file`; expects a JSON response containing `document_id` and optionally `filename` / `message`.
- `POST /api/pdf/ask` — JSON body `{ "question": "...", "documentId": "..." }`; displays `answer` and any `sources` (`file_name`, `page_number`).

## Production build

```bash
npm run build
npm run preview
```
