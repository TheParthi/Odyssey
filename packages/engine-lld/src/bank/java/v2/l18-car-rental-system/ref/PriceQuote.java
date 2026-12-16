import java.util.List;

/** A price that can be wrapped by add-ons. */
public interface PriceQuote {
  long cost(long days);
  List<String> parts(long days);
}
