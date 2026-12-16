public interface ProrationPolicy {
  Proration prorate(long oldPrice, long newPrice, long daysLeft);
}
