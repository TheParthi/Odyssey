public class Employee {
  private final String id;
  private final String name;
  private final String dept;
  private long salary;
  private String managerId;

  Employee(String id, String name, String dept, long salary, String managerId) {
    this.id = id;
    this.name = name;
    this.dept = dept;
    this.salary = salary;
    this.managerId = managerId;
  }

  public String id() { return id; }
  public String name() { return name; }
  public String dept() { return dept; }
  public long salary() { return salary; }
  public String managerId() { return managerId; }
  public boolean hasManager() { return managerId != null; }
  void setSalary(long next) { salary = next; }
  void setManagerId(String next) { managerId = next; }
}
