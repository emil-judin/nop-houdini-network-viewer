### Added

- The Parameter Inspector shows multiparms like Houdini's Parameter Pane: the count row ("Number of Attributes: 3"), read-only, then each entry in its own numbered block. Parameters that a hide-when rule hides inside one entry (for example Attribute Create's "Value" of a string attribute) are left out of that entry only (schema 1.6.0, `multiparmIndex`). Re-export to get the blocks; older exports show the count and their entries in one block.
