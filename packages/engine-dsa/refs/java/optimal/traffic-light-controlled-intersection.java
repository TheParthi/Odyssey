import java.util.*;
class TrafficLight {
    private int green = 1;
    void carArrived(int carId, int roadId, int direction, List<String> log) {
        if (green != roadId) {
            green = roadId;
            log.add("Road " + (roadId == 1 ? "A" : "B") + " turns green");
        }
        log.add("Car " + carId + " crosses road " + (roadId == 1 ? "A" : "B") + " in direction " + direction);
    }
}
class Solution {
    public String[] solve(int[] cars, int[] directions) {
        TrafficLight light = new TrafficLight();
        List<String> log = new ArrayList<>();
        for (int i = 0; i < cars.length; i++) {
            int roadId = directions[i] <= 2 ? 1 : 2;
            light.carArrived(cars[i], roadId, directions[i], log);
        }
        return log.toArray(new String[0]);
    }
}
