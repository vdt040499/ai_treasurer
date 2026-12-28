"""Supabase client."""
import httpx
from supabase import Client, ClientOptions, create_client

from app.core.config import settings

# Request handlers run in a thread pool and share this client. HTTP/1.1 gives each concurrent
# request its own connection. The long keep-alive outlives the frontend's 60 s polling, which
# saves a TLS handshake per poll.
_http_client = httpx.Client(
    timeout=httpx.Timeout(10, connect=5),
    limits=httpx.Limits(max_connections=20, max_keepalive_connections=10, keepalive_expiry=300),
    follow_redirects=True,
)

# Prefer the service role key (bypasses RLS). settings.validate() guarantees one of them is set.
_client: Client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SERVICE_ROLE_KEY or settings.SUPABASE_KEY,
    options=ClientOptions(httpx_client=_http_client),
)


def get_supabase_client() -> Client:
    return _client
