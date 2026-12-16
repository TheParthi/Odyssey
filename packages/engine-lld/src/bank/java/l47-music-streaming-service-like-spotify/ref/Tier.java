/** What a subscription tier allows. null means "no limit" / "no ads". */
public interface Tier {
  String name();

  Long skipsPerSession();

  Long adEvery();
}
