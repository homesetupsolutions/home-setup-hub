# Architecture rules
- Keep authentication loading until server-backed role checks finish, and discard results from superseded sessions; protected pages must not redirect before authorization resolves.
- Test role resolution with `bun test src/lib/authRoles.test.js`; Admin access must derive from protected server roles, not email or browser storage.
- Role helpers are executable by authenticated users and service_role only; policies using them must target authenticated users so anonymous catalog reads do not fail.- Use the shared businessContact values for primary call/text contact controls and the SMS sender; a single number must serve both channels. Test with `bun test src/lib/businessContact.test.js`.
