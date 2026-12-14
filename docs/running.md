# How to run the app

Every command runs on this laptop. Nothing here publishes a build.

## In a browser, on fake lights

```sh
npm run dev
```

Open `http://localhost:5180`. The whole API runs in the page on a made-up house of 7 lights in 4 rooms. No real light gets a message. Add `?house=phone` to the address to run the iPhone code path in the browser. A browser cannot search the network, so that house starts with no lights. Add `?slow=600` to make each fake light take a change 600 ms late, as a busy mesh of real lights does.

## In a browser, on the real lights

```sh
npm run dev:house
```

This starts the API on the laptop (Node) and the page beside it, on the same address. The API finds the real lights and the page controls them. `npm run dev:laptop-fake` is the same with fake lights behind the laptop API.

## The laptop app (Electron)

```sh
npm run laptop
```

This builds the page and the Electron main file, then opens the app on the real lights. `npm run laptop:fake` opens it on the fake house. `npm run dist:laptop` makes the Windows installer with `--publish never`. Run it from a folder outside OneDrive, because electron-builder cannot write inside OneDrive.

## The iPhone app (Capacitor)

```sh
npm run phone
```

This builds the page and copies it into the `ios` project with `cap sync ios`. To put the app on an iPhone, open `ios/App` in Xcode on a Mac. In the iPhone app the API runs in the page and talks to the lights directly.

## Storybook

```sh
npm run storybook
```

Open `http://localhost:6016`. Every primitive, composite and page part has stories. The group "Pages / Home / User stories" plays each user story on the fake house.

## Checks

```sh
npm run lint
```

```sh
npm test
```

`npm run lint` ends with `lint passed` or with the names of the failed checks. `npm test` runs the unit tests (Node) and the story tests (Chromium). To read the real house with no write:

```sh
npx tsx scripts/read-house.ts <a folder for the store>
```
