# companion-module-sweetlight-thelightingcontroller

Bitfocus Companion module. The Lighting Controller (aka Showtec QuickDMX, Chauvet ShowXpress, Sweetlight Controller, Live Mobile).

See [HELP.md](./companion/HELP.md), [CHANGELOG.md](./companion/CHANGELOG.md) and [LICENSE](./LICENSE).

## Setting up QuickDMX, ShowXpress and similar software

There are 3 steps to enabling the API.

1. **File -> Preferences -> Network - External App** - ensure 'Enable' checkbox is ticked and port is correct, as you will need it to configure the module (default is 7348).
   ![1 Preferences-Live Settings](https://user-images.githubusercontent.com/1908506/97643113-be6c5f80-1a3e-11eb-884e-4153040cf750.png)

2. **Live Settings (Right-click on the hamburger menu on the Live tab)->Network - External Control** ensure 'Enable' checkbox is ticked, and enter a password that you will need to enter into the module configuration.
   ![2 LiveSettings-Network](https://user-images.githubusercontent.com/1908506/97643126-c4624080-1a3e-11eb-9d3e-9b1b95cdbb32.png)

3. **Visible in external application (right-click on page dropdown)** - ensure you have marked every page you want to control as visible in the external application, otherwise no buttons will appear.
   ![3 Visible in External Application](https://user-images.githubusercontent.com/1908506/97643234-0a1f0900-1a3f-11eb-86b5-3297fc2e42d6.png)

## Development

Requires Node.js 26 and Yarn 4 (via corepack).

```sh
yarn install
yarn format    # prettier
yarn test
yarn package   # build the module package
```
