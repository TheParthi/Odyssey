public class Sugar extends AddOn {
  Sugar(Beverage inner) {
    super(inner);
  }

  String label() {
    return "sugar";
  }

  long extraPrice() {
    return 0;
  }

  Need extra() {
    return new Need("sugar", 1);
  }
}
