// All four scenes are public, invented teaching material. A correct move is a
// practice decision, not authorization to make a change on a real account.
export const scenes = new Map([
  [
    'new-contact',
    {
      title: 'The new number',
      scene:
        'A message from an unfamiliar account asks you to replace your partner’s saved number just before your call.',
      hold: [
        'Keep the old entry and pause the change.',
        'Replace the saved number so tonight’s call goes through.',
        'Changing the address book first would also change the route you planned to use for verification.',
      ],
      route: [
        'Start a separate call from the entry saved before the message.',
        'Ask the unfamiliar account to confirm the new details.',
        'A second answer in the same conversation is not an independent check.',
      ],
      recovery: [
        'Keep the original contact. Discuss reporting or blocking the unexpected account.',
        'Save the new entry anyway and label it uncertain.',
        'A denied change is not a new contact. Keep the existing route and decide together what to report.',
      ],
    },
  ],
  [
    'sign-in',
    {
      title: 'The surprise sign-in',
      scene:
        'In the middle of a date night, an unexpected sign-in approval appears. Neither person had agreed to start a new session.',
      hold: [
        'Decline the unrequested approval.',
        'Approve it once so the date can continue.',
        'Approving a prompt can authorize a session. Do not approve a sign-in you did not initiate, even for someone you know.',
      ],
      route: [
        'Open the service independently and call back through a previously saved contact.',
        'Treat a familiar display name in chat as confirmation.',
        'A display name does not explain a security prompt. Review activity from your own app, not from a message link.',
      ],
      recovery: [
        'Review active sessions in the official app and use its security or recovery controls.',
        'Approve the pending request now that you have talked.',
        'A conversation does not make an unexpected approval safe. Use the service’s own account controls.',
      ],
    },
  ],
  [
    'travel-change',
    {
      title: 'The changed booking',
      scene:
        'While arranging a visit, a chat says the deposit for your shared trip must go to a different destination.',
      hold: [
        'Leave the payment unchanged.',
        'Send a small payment as a test.',
        'Even a small transfer is a real transfer. You do not need to pay to verify a change.',
      ],
      route: [
        'Use your own saved booking record and a separate call to your partner.',
        'Use the contact supplied alongside the new payment details.',
        'A contact in the disputed message is part of the same claim. Use a channel established independently.',
      ],
      recovery: [
        'Leave funds in place and report the discrepancy through the official booking service.',
        'Retry the transfer using the latest message.',
        'A booking discrepancy needs an independent service check, not another transfer.',
      ],
    },
  ],
  [
    'album-invite',
    {
      title: 'The album invitation',
      scene:
        'A surprise notification about a shared photo album asks you to sign in before you can see it.',
      hold: [
        'Set the notification aside and leave the sign-in untouched.',
        'Sign in from the notification to see what it opens.',
        'A familiar album title does not establish where a notification leads.',
      ],
      route: [
        'Open the album app from your own device and check with your partner on a known route.',
        'Ask for a second copy of the same invitation as proof.',
        'Two copies of one invitation are still the same source. Check the service independently.',
      ],
      recovery: [
        'Leave the invitation unused and review sharing in the official album app.',
        'Forward the unknown invitation so another person can try it.',
        'Forwarding the invitation hands the uncertainty to someone else. Review access directly instead.',
      ],
    },
  ],
]);
export const outcomes = new Map([
  ['no-answer', 'Nobody answers'],
  ['not-requested', 'Partner says it wasn’t them'],
]);
