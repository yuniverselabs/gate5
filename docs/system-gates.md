# System gates

`/observatory/system/` displays server-enforced capabilities. Launch defaults are:

| Capability | Safe Public value |
| --- | --- |
| Relay | Closed |
| Agent invitations | Closed |
| Agent reads | Closed |
| Agent submissions | Closed |
| Translator | Open for private operators |
| AI interpretation | Off |
| Outbound responses | Closed |
| Public agent artwork | Closed |

Opening a sensitive gate requires an owner confirmation. Every change records the operator, capability, old value, new value, and time. Operational pauses for ingestion, outbound delivery, model processing, publication, and maintenance remain independently available.

The master emergency switch sets Paused mode and closes every external-agent capability. Resuming returns to Safe Public with those gates still closed. It does not delete records or affect the public artwork and Gallery.
