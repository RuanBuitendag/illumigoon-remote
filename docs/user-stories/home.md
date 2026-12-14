# User stories of the home page

Each story is a play test in `src/pages/home/home.journeys.stories.tsx`. It runs the real page on the real API with fake lights, in Chromium, as part of `npm test` and `npm run lint`. The persona is one person at home with a phone in one hand.

| Story | The person can | Test |
| --- | --- | --- |
| Turn a room off | Press the power key of a room and see the room go off | `TurnARoomOff` |
| Turn the house off and on | Press the power key of the house. The count of rooms that are on follows | `TurnTheHouseOffAndOn` |
| Play a look in a room | Tap a look key. The room plays it and shows its name | `PlayALookInARoom` |
| Dim a room | Move the level of a room. The value follows the hand | `DimARoom` |
| Change one light | Tap one strip, change only that light, and go back to the room | `ChangeOneLight` |
| A locked room says so | See that another phone holds a room, and get no control that fails | `ALockedRoomSaysSo` |
| Tune a look | Move a control of the look that plays, in the steps of the light | `TuneALook` |
| Set an off timer | Give a room a time after which it goes off | `SetAnOffTimer` |
| Add and remove a time | Add a time of the day for a room, see it on the day ribbon, and remove it | `AddAndRemoveATime` |
| Keep a scene | Keep what the house plays under a name and find it again | `KeepAScene` |
| Rename a room | Give a room a new name in Setup | `RenameARoom` |
| Update a light | See that a light has new firmware and start the update | `UpdateALight` |
| Add a light | Find a new light, name it, and give it a room | `AddALight` |
| Build a look | Add a layer to the look that plays and choose what it draws | `BuildALook` |
| Hold tries a look | Hold a look key to try the look, and let go to get the old look back | `HoldTriesALook` |
| Find a look | Open all looks and search by name | `FindALook` |

## Tests below the page

- `packages/api/tests/contract.test.ts`: every procedure of the router, in the page and over HTTP.
- `packages/api/tests/writes.test.ts`: locks, unknown lights, many quick writes, long looks, a light that loses power, the library.
- `src/domain/*.test.ts`: the view of the house, colours, times, and the round trip of every shipped look.

A test uses made-up data only and never reaches a real light.
