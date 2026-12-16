public class Vehicle {
  private final String plate;
  private final String size;
  private final boolean staff;

  Vehicle(String plate, String size, boolean staff) {
    this.plate = plate;
    this.size = size;
    this.staff = staff;
  }

  public String plate() { return plate; }
  public String size() { return size; }
  public boolean isStaff() { return staff; }
}
