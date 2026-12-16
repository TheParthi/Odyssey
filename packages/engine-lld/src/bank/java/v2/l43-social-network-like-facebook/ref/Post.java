import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

public class Post {
  final String id;
  final long seq;
  final User author;
  private final String text;
  final long at;
  final Audience audience;
  private final Set<String> likes = new LinkedHashSet<>();
  final List<Comment> comments = new ArrayList<>();

  Post(String id, long seq, User author, String text, long at, Audience audience) {
    this.id = id;
    this.seq = seq;
    this.author = author;
    this.text = text;
    this.at = at;
    this.audience = audience;
  }

  /** The new like count, or -1 when the user already liked it. */
  long like(String user) {
    if (likes.contains(user)) return -1;
    likes.add(user);
    return likes.size();
  }

  long addComment(Comment c) {
    comments.add(c);
    return comments.size();
  }

  String shortText(boolean withAuthor) {
    return id + (withAuthor ? " " + author.name : "") + " \"" + text + "\"";
  }
}
