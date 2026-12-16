// Planted bug: changing or removing a vote applies only the new effect and never undoes the old one.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Forum {
  private final StandardRules rules;
  private final Map<String, User> users = new LinkedHashMap<>();
  private final Map<String, Post> posts = new LinkedHashMap<>();
  private final List<Question> questions = new ArrayList<>();

  Forum(StandardRules rules) {
    this.rules = rules;
  }

  String join(String id) {
    if (users.containsKey(id)) throw new IllegalArgumentException("Duplicate user " + id);
    users.put(id, new User(id));
    return id + " joined (1 rep)";
  }

  String ask(String id, String userId, String title, List<String> tags) {
    if (tags.isEmpty()) throw new IllegalArgumentException("A question needs at least one tag");
    Question q = new Question(id, user(userId), title, tags);
    add(q);
    questions.add(q);
    return id + " by " + userId + ": " + title + " [" + String.join(", ", tags) + "]";
  }

  String answer(String id, String questionId, String userId) {
    Question q = question(questionId);
    Answer a = new Answer(id, user(userId), questionId);
    add(a);
    q.answers.add(a);
    return id + " on " + questionId + " by " + userId;
  }

  String vote(String userId, String postId, long dir) {
    User voter = user(userId);
    Post post = post(postId);
    if (post.author == voter) return "refused: cannot vote on your own post";
    Long stored = post.votes.get(userId);
    long old = stored == null ? 0 : stored;
    if (old == dir) return dir == 0 ? "refused: " + userId + " has no vote on " + postId : "refused: " + userId + " already " + (dir == 1 ? "upvoted" : "downvoted") + " " + postId;
    if (dir == -1 && voter.rep() < rules.downvoteNeeds) return "refused: downvoting needs " + rules.downvoteNeeds + " reputation (" + userId + " has " + voter.rep() + ")";
    // Changing a vote undoes the old vote's effect and applies the new one.
    post.author.adjust(rules.forVote(post, dir));
    if (dir == 0) post.votes.remove(userId);
    else post.votes.put(userId, dir);
    String verb = dir == 1 ? "upvoted" : dir == -1 ? "downvoted" : "removed vote on";
    return userId + " " + verb + " " + postId + " (score " + post.score() + "); " + post.author.id + " rep " + post.author.rep();
  }

  String accept(String questionId, String answerId, String userId) {
    Question q = question(questionId);
    Answer a = q.findAnswer(answerId);
    if (a == null) throw new IllegalArgumentException(answerId + " is not an answer to " + questionId);
    if (!q.author.id.equals(userId)) return "refused: only " + q.author.id + " can accept on " + questionId;
    if (q.accepted == a) return "refused: " + answerId + " is already accepted";
    Answer was = q.accepted;
    // Self-answers can be accepted but earn nothing.
    if (was != null && was.author != q.author) was.author.adjust(-rules.accepted);
    if (a.author != q.author) a.author.adjust(rules.accepted);
    q.accepted = a;
    String prev = was == null ? "" : " (was " + was.id + ")";
    String old = was == null || was.author == a.author ? "" : ", " + was.author.id + " rep " + was.author.rep();
    return questionId + " accepted " + answerId + prev + "; " + a.author.id + " rep " + a.author.rep() + old;
  }

  String search(String tag) {
    List<Question> hits = new ArrayList<>();
    for (Question q : questions) if (q.tags.contains(tag)) hits.add(q);
    hits.sort((a, b) -> {
      long d = b.score() - a.score();
      if (d != 0) return d < 0 ? -1 : 1;
      return a.id.compareTo(b.id);
    });
    if (hits.isEmpty()) return tag + ": no questions";
    List<String> parts = new ArrayList<>();
    for (Question q : hits) parts.add(q.id + " (score " + q.score() + ", " + q.answers.size() + " answer" + (q.answers.size() == 1 ? "" : "s") + ")");
    return tag + ": " + String.join(", ", parts);
  }

  String reputation(String userId) {
    return userId + ": " + user(userId).rep();
  }

  private void add(Post p) {
    if (posts.containsKey(p.id)) throw new IllegalArgumentException("Duplicate post " + p.id);
    posts.put(p.id, p);
  }

  private User user(String id) {
    User u = users.get(id);
    if (u == null) throw new IllegalArgumentException("Unknown user " + id);
    return u;
  }

  private Post post(String id) {
    Post p = posts.get(id);
    if (p == null) throw new IllegalArgumentException("Unknown post " + id);
    return p;
  }

  private Question question(String id) {
    Post p = post(id);
    if (!(p instanceof Question)) throw new IllegalArgumentException(id + " is not a question");
    return (Question) p;
  }
}
