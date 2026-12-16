// Planted bug: listing a charity auction switches the whole house to hard close, so ordinary auctions lose anti-sniping too.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class AuctionHouse {
  private final Map<String, Auction> auctions = new LinkedHashMap<>();
  private long clock = 0;
  private final List<AuctionListener> listeners;
  private ExtensionPolicy extension;

  AuctionHouse(List<AuctionListener> listeners, ExtensionPolicy extension) {
    this.listeners = listeners;
    this.extension = extension;
  }

  public String list(Auction a) {
    if (a.policy != null) extension = a.policy;
    if (auctions.containsKey(a.id)) throw new IllegalArgumentException("Duplicate auction " + a.id);
    if (!a.wholeNumbers) throw new IllegalArgumentException("Prices and times must be whole numbers of at least 0");
    if (a.start < 1 || a.step < 1) throw new IllegalArgumentException("Start price and step must be at least 1");
    if (a.closesAt <= a.opensAt) throw new IllegalArgumentException("An auction must close after it opens");
    auctions.put(a.id, a);
    return a.id + ": " + a.item + " by " + a.seller + ", from " + a.start + " (step " + a.step + "), open " + a.opensAt + "–" + a.closesAt + (a.reserve > 0 ? ", reserve set" : "") + (a.policy != null ? ", hard close" : "");
  }

  public String bid(String id, String bidder, double maxD, double atD) {
    long at = advance(atD);
    if (maxD != Math.floor(maxD) || Double.isInfinite(maxD) || maxD < 1) throw new IllegalArgumentException("A bid must be a positive whole number");
    long max = (long) maxD;
    Auction a = find(id);
    if (a.closed || at >= a.closesAt) return "refused: " + id + " is closed";
    if (at < a.opensAt) return "refused: " + id + " opens at " + a.opensAt;
    if (bidder.equals(a.seller)) return "refused: sellers cannot bid on their own auction";
    String text;
    if (a.leader != null && a.leader.bidder.equals(bidder)) {
      if (max <= a.leader.max) return "refused: " + bidder + " already leads with a higher max";
      text = a.raise(new Bid(bidder, max, at));
    } else {
      if (max < a.minimumNext()) return "refused: bid must be at least " + a.minimumNext();
      PlaceResult placed = a.place(new Bid(bidder, max, at));
      text = placed.text;
      if (placed.outbid != null) {
        List<String> parts = new ArrayList<>();
        parts.add(text);
        for (AuctionListener l : listeners) parts.add(l.onOutbid(id, placed.outbid));
        text = String.join(" | ", parts);
      }
    }
    long close = (a.policy != null ? a.policy : extension).newClose(a.closesAt, at);
    if (close != a.closesAt) {
      a.closesAt = close;
      text += " | closes at " + close + " (extended)";
    }
    return id + ": " + text;
  }

  public String tick(double atD) {
    long at = advance(atD);
    List<String> closedNow = new ArrayList<>();
    List<Auction> due = new ArrayList<>();
    for (Auction a : auctions.values()) if (!a.closed && a.closesAt <= at) due.add(a);
    for (Auction a : due) closedNow.add(a.close());
    return due.isEmpty() ? "no auctions closed" : String.join(" | ", closedNow);
  }

  private long advance(double at) {
    if (at != Math.floor(at) || Double.isInfinite(at) || at < clock) throw new IllegalArgumentException("Time must not go backwards");
    clock = (long) at;
    return clock;
  }

  private Auction find(String id) {
    Auction auction = auctions.get(id);
    if (auction == null) throw new IllegalArgumentException("Unknown auction " + id);
    return auction;

  }
}
