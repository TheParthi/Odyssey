import java.util.List;

public interface Beverage {
  String name();

  long price();

  List<Need> needs();
}
