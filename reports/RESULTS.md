# AgentReplayDebugger — measured local run

Recorded authored tool responses replayed offline; no new LLM reasoning, provider calls or signatures. Hashes detect consistency, not authenticity.

## Results

```json
{
  "trace": [
    {
      "input_id": "a",
      "input_sha256": "18c1440493bb194b5444a369ac4a0c8c1a0be084b18bfbeb6f3730976c594f2c",
      "output": {
        "id": "a",
        "status": "recorded fixture response"
      },
      "output_sha256": "cd577be67ba832f733d07563354559a527f9f6ca7172a8ed7c97b1844759e778"
    },
    {
      "input_id": "b",
      "input_sha256": "14dd819ae0b911bc79156d4a4f9631b1558fad52acada86bb523bece16cf6dcc",
      "output": {
        "id": "b",
        "status": "recorded fixture response"
      },
      "output_sha256": "676c5124b52d1d662a29389c97ae507992ebd13f6d61486327f56be0bf803d62"
    }
  ],
  "replayed_outputs": [
    {
      "id": "a",
      "status": "recorded fixture response"
    },
    {
      "id": "b",
      "status": "recorded fixture response"
    }
  ],
  "changed_snapshot_blocked": true,
  "checks": [
    "Deterministic snapshot replay",
    "Changed input refused"
  ],
  "scope": "Recorded authored tool responses replayed offline; no new LLM reasoning, provider calls or signatures. Hashes detect consistency, not authenticity."
}
```

Local experiment assertions passed. This does not establish production readiness or performance on real customer data. Source fingerprints and dependency versions are in results.json.
