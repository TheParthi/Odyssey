public class Track {
  final String id;
  private final String title;
  private final String artist;
  final long secs;

  Track(String id, String title, String artist, long secs) {
    this.id = id;
    this.title = title;
    this.artist = artist;
    this.secs = secs;
  }

  String label() {
    return id + " \"" + title + "\" (" + artist + ")";
  }

  String length() {
    long s = secs % 60;
    return (secs / 60) + ":" + (s < 10 ? "0" : "") + s;
  }
}
