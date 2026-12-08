// Service worker intentionally left as a no-op.
// Push notifications were removed, so there are no push/notificationclick
// handlers here. The file remains only so the existing registration in
// AuthProvider resolves and any previously installed worker (which handled
// push) is replaced on the client's next load.
