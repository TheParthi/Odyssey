public class Vehicle {
  private final String plate;
  private final String size;

  Vehicle(String plate, String size) {
    this.plate = plate;
    this.size = size;
  }

  public String plate() { return plate; }
  public String size() { return size; }
}
