import java.util.*;

class Solution {
    public int solve(int[] start, int[] end) {
        Integer[] order = new Integer[start.length];
        for (int i = 0; i < order.length; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> end[a] != end[b] ? Integer.compare(end[a], end[b]) : a - b);
        int count = 0;
        long freeAfter = Long.MIN_VALUE;
        for (int i : order) {
            if (start[i] > freeAfter) { count++; freeAfter = end[i]; }
        }
        return count;
    }
}
