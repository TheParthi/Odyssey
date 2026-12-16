import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        List<Integer> all = new ArrayList<>();
        for (int[] row : grid) {
            for (int v : row) {
                all.add(v);
            }
        }
        Collections.sort(all);
        return all.get(all.size() / 2);
    }
}
