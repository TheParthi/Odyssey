import java.util.*;

class Solution {
    public double solve(int[] values, int[] weights, int capacity) {
        int n = values.length;
        Integer[] order = new Integer[n];
        for (int i = 0; i < n; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> Long.compare((long) values[b] * weights[a], (long) values[a] * weights[b]));
        long room = capacity;
        double total = 0;
        for (int i : order) {
            if (room == 0) break;
            long take = Math.min(weights[i], room);
            total += (double) values[i] * take / weights[i];
            room -= take;
        }
        return total;
    }
}