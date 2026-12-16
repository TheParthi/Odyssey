/** A proxy bid: the most this bidder is willing to pay. The visible price is computed, never the max itself. */
public class Bid {
  final String bidder;
  final long max;
  final long at;

  Bid(String bidder, long max, long at) {
    this.bidder = bidder;
    this.max = max;
    this.at = at;
  }

  boolean beats(Bid other) {
    return max > other.max;
  }
}
