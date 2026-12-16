public class ExtraShot extends AddOn {
  ExtraShot(Beverage inner) {
    super(inner);
  }

  String label() {
    return "extra shot";
  }

  long extraPrice() {
    return 30;
  }

  Need extra() {
    return new Need("coffee", 1);
  }
}
