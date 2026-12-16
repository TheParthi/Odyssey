/** A path split into its parent folder and last name. */
public class Location {
  final Folder parent;
  final String name;

  Location(Folder parent, String name) {
    this.parent = parent;
    this.name = name;
  }
}
