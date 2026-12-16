public class OutbidNotifier implements AuctionListener {
  public String onOutbid(String auctionId, String bidder) {
    return "notify " + bidder + ": outbid on " + auctionId;
  }
}
