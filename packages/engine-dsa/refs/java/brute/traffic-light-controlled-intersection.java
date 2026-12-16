import java.util.*;

class Solution {
    public String[] solve(int[] cars, int[] directions) {
        List<String> log = new ArrayList<>();
        for (int i = 0; i < cars.length; i++) {
            int roadId = directions[i] <= 2 ? 1 : 2;
            int green = 1;
            for (int p = 0; p < i; p++) green = directions[p] <= 2 ? 1 : 2;
            String name = roadId == 1 ? "A" : "B";
            if (green != roadId) log.add("Road " + name + " turns green");
            log.add("Car " + cars[i] + " crosses road " + name + " in direction " + directions[i]);
        }
        return log.toArray(new String[0]);
    }
}
