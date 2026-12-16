import java.util.*;

class Solution {
    public int solve(int[] heights, int drinks, int ropes) {
        int best = 0;
        for (int j = 1; j < heights.length; j++) {
            List<Integer> climbs = new ArrayList<>();
            for (int t = 1; t <= j; t++) if (heights[t] > heights[t - 1]) climbs.add(heights[t] - heights[t - 1]);
            climbs.sort(Collections.reverseOrder());
            long cost = 0;
            for (int t = ropes; t < climbs.size(); t++) cost += climbs.get(t);
            if (cost > drinks) break;
            best = j;
        }
        return best;
    }
}
