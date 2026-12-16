public class TypeSpec {
  final String name;
  final long capacity;
  final long early;
  final long earlyPrice;
  final long price;

  TypeSpec(String name, long capacity, long early, long earlyPrice, long price) {
    this.name = name;
    this.capacity = capacity;
    this.early = early;
    this.earlyPrice = earlyPrice;
    this.price = price;
  }
}
