public class Employee {
  final String id;
  final Employee manager;

  Employee(String id, Employee manager) {
    this.id = id;
    this.manager = manager;
  }

  public String describe() {
    return manager == null ? id + " has no manager" : id + " reports to " + manager.id;
  }
}
