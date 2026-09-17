CREATE TABLE call_reports (
    id BIGSERIAL PRIMARY KEY,
    call_time TIMESTAMP,
    call_id UUID,
    caller_from TEXT,
    caller_to TEXT,
    direction TEXT,
    status TEXT,
    ringing INTERVAL,
    talking INTERVAL,
    cost NUMERIC(10,2),
    call_activity_details TEXT,
    sentiment TEXT,
    summary TEXT,
    transcription TEXT
);

CREATE TABLE call_reports_import (
    call_time TEXT,
    call_id TEXT,
    caller_from TEXT,
    caller_to TEXT,
    direction TEXT,
    status TEXT,
    ringing TEXT,
    talking TEXT,
    cost TEXT,
    call_activity_details TEXT,
    sentiment TEXT,
    summary TEXT,
    transcription TEXT
);