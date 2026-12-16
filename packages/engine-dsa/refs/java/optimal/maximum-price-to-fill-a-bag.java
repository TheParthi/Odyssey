import java.util.*;

class Solution {
    public double solve(int[][] items, int capacity) {
        Integer[] order = new Integer[items.length];
        for (int k = 0; k < items.length; k++) order[k] = k;
        Arrays.sort(order, (a, b) -> Long.compare((long) items[b][0] * items[a][1], (long) items[a][0] * items[b][1]));
        long room = capacity;
        double total = 0;
        for (int pos = 0; pos < order.length && room > 0; pos++) {
            int id = order[pos];
            long take = Math.min(room, items[id][1]);
            total += (double) items[id][0] * take / items[id][1];
            room -= take;
        }
        if (room > 0) return -1;
        return total;
    }
}
