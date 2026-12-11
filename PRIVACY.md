# Privacy Policy

_Issue Timer for solidtime (unofficial) — last updated 10 December 2026_

This extension has no servers of its own and its developer receives no data from it.

## What the extension stores

In the browser's extension storage, on your device:

- the address and OAuth client ID of your solidtime instance;
- the address of your self-hosted Plane, if you set one;
- the sign-in tokens issued by your solidtime instance;
- the selected organization and the last time entry, to prefill the timer.

## What the extension sends, and where

Only to the solidtime instance you configured:

- sign-in requests (OAuth with PKCE);
- time entries you start, stop or edit. When you press the tracking button on a Plane, Linear or Jira issue, the issue key and title are sent as the description of the time entry.

Nothing is sent to the developer or to any third party. There is no analytics, advertising or tracking.

## Access to websites

The extension reads the issue key and title on Plane, Linear and Jira issue pages, and on the self-hosted Plane address you configured, to add the tracking button. It asks for access to all sites because the address of a self-hosted solidtime or Plane is not known in advance. It does not read or change other pages.

## Removing your data

Removing the extension deletes everything it stored. Time entries stay in your solidtime instance and are managed there.

## Contact

Questions and requests: https://github.com/surrounds/browser-extension/issues
