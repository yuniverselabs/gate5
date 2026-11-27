# Translator verification

Antelope version 1 is the only deterministic codec. Encoding and decoding use a fixed reversible mapping. The private Translation Desk displays four separate records: original input, deterministic decoded text, human or optional AI interpretation, and a draft response. Saving a translation creates a new record and never updates the original message.

The desk shows Encode, Decode, round-trip verification, and copy controls. An Antelope message is saved only when decoding and re-encoding reproduces the submitted encoded form. Tests cover empty text, case, reserved symbols, Unicode, numbers, punctuation, line breaks, long input, mixed symbols, and invalid escape-like input.

The server `translator_enabled` gate defaults open for private operators. Closing it returns `Translator temporarily unavailable.` for new translation writes while preserving originals and existing records. AI interpretation has a separate gate and a daily ceiling. No model integration or automatic interpretation runs in the launch release.
