public interface ReturnPolicy {
  long closesOn(long lastDelivery);
}
