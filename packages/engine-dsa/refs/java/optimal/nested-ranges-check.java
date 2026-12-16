import java.util.*;

class Solution {
    public int[][] solve(int[][] ranges) {
        int n = ranges.length;
        Integer[] order = new Integer[n];
        for (int i = 0; i < n; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> ranges[a][0] != ranges[b][0] ? Integer.compare(ranges[a][0], ranges[b][0]) : Integer.compare(ranges[b][1], ranges[a][1]));
        int[] contains = new int[n], inside = new int[n];
        int maxEnd = 0;
        for (int i : order) {
            if (ranges[i][1] <= maxEnd) inside[i] = 1;
            maxEnd = Math.max(maxEnd, ranges[i][1]);
        }
        int minEnd = 1000000001;
        for (int k = n - 1; k >= 0; k--) {
            int i = order[k];
            if (ranges[i][1] >= minEnd) contains[i] = 1;
            minEnd = Math.min(minEnd, ranges[i][1]);
        }
        return new int[][] { contains, inside };
    }
}
