import java.util.*;

class Solution {
    public int solve(int[] sticks) {
        List<Long> rest = new ArrayList<>();
        for (int s : sticks) rest.add((long) s);
        long cost = 0;
        while (rest.size() > 1) {
            Collections.sort(rest);
            long joined = rest.get(0) + rest.get(1);
            cost += joined;
            rest.remove(0);
            rest.set(0, joined);
        }
        return (int) cost;
    }
}
