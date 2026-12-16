public class StandardRules {
  final long accepted = 15;
  final long downvoteNeeds = 15;

  long forVote(Post post, long dir) {
    return dir == 1 ? post.upvoteWorth() : dir == -1 ? -2 : 0;
  }
}
