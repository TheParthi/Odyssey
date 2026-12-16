public class ExtraMilk extends AddOn {
  ExtraMilk(Beverage inner) {
    super(inner);
  }

  String label() {
    return "extra milk";
  }

  long extraPrice() {
    return 20;
  }

  Need extra() {
    return new Need("milk", 1);
  }
}
