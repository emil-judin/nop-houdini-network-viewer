### Added

- The npm package exports `NetworkLoadingState`, `NetworkErrorState` and `MAX_NETWORK_BYTES`, so a React app that loads the network itself can show the viewer's loading and error panels and check the file size limit ([docs/EMBEDDING.md](docs/EMBEDDING.md)).

### Changed

- The largest network file the viewer reads is 10 MB instead of 100 MB (`MAX_NETWORK_BYTES`). The example networks take about 2 KB per node, so 10 MB still holds thousands of nodes, and a larger file is refused before it can freeze the tab.
- The playground uses only the public API ([decision 0010](docs/decisions/0010-one-repository-public-api.md)): it loads the SideFX Labs icons on demand like an embed, instead of bundling them up front.
