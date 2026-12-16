import java.util.List;

public interface Dispatcher {
  Elevator pick(List<Elevator> cars, long floor, long floors);
}
