import java.util.ArrayList;
import java.util.List;

public class Auction {
  Bid leader = null;
  boolean closed = false;
  private final List<Bid> bids = new ArrayList<>();
  final String id;
  final String seller;
  final String item;
  final long start;
  final long step;
  final long reserve;
  final long opensAt;
  long closesAt;
  /** The auction's own closing rule (charity: hard close), or null to use the house's. */
  ExtensionPolicy policy = null;
  private long price;
  /** True when every price and time given was a whole number of at least 0 (checked when listed). */
  final boolean wholeNumbers;

  private static boolean isWholeNonNegative(double n) {
    return !Double.isInfinite(n) && n == Math.floor(n) && n >= 0;
  }

  Auction(String id, String seller, String item, double start, double step, double reserve, double opensAt, double closesAt) {
    this.id = id;
    this.seller = seller;
    this.item = item;
    this.wholeNumbers = isWholeNonNegative(start) && isWholeNonNegative(step) && isWholeNonNegative(reserve) && isWholeNonNegative(opensAt) && isWholeNonNegative(closesAt);

    this.start = (long) start;
    this.step = (long) step;
    this.reserve = (long) reserve;
    this.opensAt = (long) opensAt;
    this.closesAt = (long) closesAt;
    this.price = this.start;
  }

  long minimumNext() {
    return leader == null ? start : price + step;
  }

  /** Applies a valid bid from someone who is not the current leader. */
  PlaceResult place(Bid bid) {
    bids.add(bid);
    Bid lead = leader;
    if (lead == null) {
      leader = bid;
      return new PlaceResult(bid.bidder + " leads at " + price, null);
    }
    if (bid.beats(lead)) {
      leader = bid;
      price = Math.min(bid.max, lead.max + step);
      return new PlaceResult(bid.bidder + " leads at " + price, lead.bidder);
    }
    // The leader's proxy answers automatically, one step above the challenger, capped at the leader's max. Ties go to the earlier bid.
    price = Math.min(lead.max, bid.max + step);
    return new PlaceResult(lead.bidder + " still leads at " + price + " (" + bid.bidder + " outbid by proxy)", null);
  }

  String raise(Bid bid) {
    bids.add(bid);
    leader = bid;
    return bid.bidder + " raised own max; price stays " + price;
  }

  String close() {
    closed = true;
    if (leader == null) return id + " unsold (no bids)";
    if (price < reserve) return id + " unsold (reserve " + reserve + " not met at " + price + ")";
    return id + " sold to " + leader.bidder + " for " + price;
  }
}
