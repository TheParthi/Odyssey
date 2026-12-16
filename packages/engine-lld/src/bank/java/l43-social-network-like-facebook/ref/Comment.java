public class Comment {
  final User author;
  final String text;

  Comment(User author, String text) {
    this.author = author;
    this.text = text;
  }

  boolean hiddenFrom(User viewer) {
    return viewer.blocks(author.name) || author.blocks(viewer.name);
  }
}
