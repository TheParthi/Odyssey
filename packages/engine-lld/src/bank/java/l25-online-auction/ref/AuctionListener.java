/** Observer: told when a bidder is outbid; returns the notice. */
public interface AuctionListener {
  String onOutbid(String auctionId, String bidder);
}
