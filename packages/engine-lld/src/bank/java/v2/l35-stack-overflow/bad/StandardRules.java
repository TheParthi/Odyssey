// Planted bug: the voter is charged for downvoting questions too, not only answers.
public class StandardRules {
  final long accepted = 15;
  final long downvoteNeeds = 15;

  long forVote(Post post, long dir) {
    return dir == 1 ? post.upvoteWorth() : dir == -1 ? -2 : 0;
  }

  /** What a vote costs the voter: a downvote on an answer costs 1; nothing else costs anything. */
  long forVoter(Post post, long dir) {
    return dir == -1 ? -1 : 0;
  }
}
