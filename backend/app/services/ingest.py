"""Document ingestion: extract text from uploads, chunk it, and prepare it for retrieval."""
import csv
import html
import io
import ipaddress
import re
from pathlib import Path
from urllib.parse import urlparse

import docx
import httpx
from pypdf import PdfReader


class IngestError(Exception):
    pass


SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".doc", ".txt", ".md", ".csv", ".tsv"}


def extract_text(filename: str, data: bytes) -> str:
    ext = Path(filename).suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise IngestError(f"Unsupported file type '{ext}'. Upload PDF, DOCX, TXT, MD, CSV or TSV.")

    if ext == ".pdf":
        reader = PdfReader(io.BytesIO(data))
        pages = [(page.extract_text() or "") for page in reader.pages]
        return "\n\n".join(p for p in pages if p.strip())

    if ext in {".docx", ".doc"}:
        document = docx.Document(io.BytesIO(data))
        paragraphs = [p.text for p in document.paragraphs]
        for table in document.tables:
            for row in table.rows:
                paragraphs.append(" | ".join(cell.text for cell in row.cells))
        return "\n".join(paragraphs)

    if ext == ".csv":
        raw = data.decode("utf-8", errors="replace")
        reader = csv.reader(io.StringIO(raw))
        return "\n".join(" | ".join(row) for row in reader)

    if ext == ".tsv":
        raw = data.decode("utf-8", errors="replace")
        reader = csv.reader(io.StringIO(raw), delimiter="\t")
        return "\n".join(" | ".join(row) for row in reader)

    return data.decode("utf-8", errors="replace")


async def fetch_url_text(url: str) -> str:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise IngestError("Enter a valid http(s) URL.")
    host = parsed.hostname
    if host in ("localhost", "127.0.0.1", "0.0.0.0", "::1"):
        raise IngestError("Local addresses cannot be ingested.")
    try:
        if ipaddress.ip_address(host).is_private:
            raise IngestError("Private addresses cannot be ingested.")
    except ValueError:
        pass  # hostname, not an IP literal

    async with httpx.AsyncClient(follow_redirects=True, timeout=30) as client:
        resp = await client.get(url, headers={"User-Agent": "VayuVoiceBot/1.0"})
    if resp.status_code >= 400:
        raise IngestError(f"Could not fetch the page (HTTP {resp.status_code}).")
    content_type = resp.headers.get("content-type", "")
    body = resp.text
    if "html" in content_type or body.lstrip().startswith("<"):
        body = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", body, flags=re.S | re.I)
        body = re.sub(r"<[^>]+>", " ", body)
        body = html.unescape(body)
    body = re.sub(r"[ \t]+", " ", body)
    body = re.sub(r"\n\s*\n+", "\n\n", body)
    return body.strip()


def chunk_text(text: str, size: int = 900, overlap: int = 150) -> list[str]:
    text = re.sub(r"\r\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    if not text:
        return []

    chunks: list[str] = []
    start = 0
    while start < len(text):
        end = min(len(text), start + size)
        if end < len(text):
            window = text[start:end]
            cut = max(window.rfind("\n\n"), window.rfind(". "), window.rfind("\n"), window.rfind("। "))
            if cut > size * 0.5:
                end = start + cut + 1
        piece = text[start:end].strip()
        if piece:
            chunks.append(piece)
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
    return chunks


def estimate_tokens(text: str) -> int:
    return max(1, len(text) // 4)
