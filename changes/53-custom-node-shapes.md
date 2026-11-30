### Added

- Custom node shapes are exported: a node whose shape is installed in a `config/NodeShapes/` folder on `HOUDINI_PATH` (the user preference folder, a package, `$HSITE`) is drawn with that shape on the web instead of as a rectangle. The export holds only the shape's drawing data, never its file or folder, and never the 36 shapes Houdini ships (schema 1.6.1, `customShapes`). Shapes that are not installed where the export runs still fall back to the rectangle.
