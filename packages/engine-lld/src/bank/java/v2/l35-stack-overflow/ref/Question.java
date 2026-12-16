import java.util.ArrayList;
import java.util.List;

public class Question extends Post {
  final String title;
  final List<String> tags;
  final List<Answer> answers = new ArrayList<>();
  Answer accepted = null;

  Question(String id, User author, String title, List<String> tags) {
    super(id, author);
    this.title = title;
    this.tags = tags;
  }

  /** The answer to this question with this id, or null. */
  Answer findAnswer(String answerId) {
    for (Answer a : answers) if (a.id.equals(answerId)) return a;
    return null;
  }

  long upvoteWorth() {
    return 5;
  }
}
