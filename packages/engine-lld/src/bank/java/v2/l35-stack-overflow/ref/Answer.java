public class Answer extends Post {
  final String questionId;

  Answer(String id, User author, String questionId) {
    super(id, author);
    this.questionId = questionId;
  }

  long upvoteWorth() {
    return 10;
  }
}
