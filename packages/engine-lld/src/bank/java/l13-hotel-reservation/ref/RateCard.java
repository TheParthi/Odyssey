public class RateCard {
  String parse(String type) {
    if (!type.equals("single") && !type.equals("double") && !type.equals("suite")) throw new IllegalArgumentException("Unknown room type " + type);
    return type;
  }

  long rate(String type) {
    if (type.equals("single")) return 100;
    if (type.equals("double")) return 150;
    return 300;
  }
}
