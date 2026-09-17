INSERT INTO call_reports (
    call_time,
    call_id,
    caller_from,
    caller_to,
    direction,
    status,
    ringing,
    talking,
    cost,
    call_activity_details,
    sentiment,
    summary,
    transcription
)
SELECT
    i.call_time::timestamp,
    i.call_id::uuid,
    i.caller_from,
    i.caller_to,
    i.direction,
    i.status,
    i.ringing::interval,
    i.talking::interval,
    i.cost::numeric(10,2),
    i.call_activity_details,
    i.sentiment,
    i.summary,
    i.transcription
FROM call_reports_import i
WHERE i.call_time <> 'Totals'

AND NOT EXISTS (
    SELECT 1
    FROM call_reports c
    WHERE c.call_id = i.call_id::uuid
      AND c.call_time = i.call_time::timestamp
      AND c.caller_from IS NOT DISTINCT FROM i.caller_from
      AND c.caller_to IS NOT DISTINCT FROM i.caller_to
      AND c.direction IS NOT DISTINCT FROM i.direction
      AND c.status IS NOT DISTINCT FROM i.status
      AND c.ringing = i.ringing::interval
      AND c.talking = i.talking::interval
      AND c.cost = i.cost::numeric(10,2)
      AND c.call_activity_details IS NOT DISTINCT FROM i.call_activity_details
);