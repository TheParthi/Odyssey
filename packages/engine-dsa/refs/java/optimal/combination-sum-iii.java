import java.util.*;

class Solution {
    private final List<int[]> out = new ArrayList<>();
    private final List<Integer> picked = new ArrayList<>();
    private int k;

    public int[][] solve(int k, int n) {
        this.k = k;
        go(1, n);
        return out.toArray(new int[0][]);
    }

    private void go(int start, int left) {
        if (picked.size() == k) {
            if (left == 0) out.add(picked.stream().mapToInt(Integer::intValue).toArray());
            return;
        }
        for (int d = start; d <= 9; d++) {
            if (d > left) break;
            picked.add(d);
            go(d + 1, left - d);
            picked.remove(picked.size() - 1);
        }
    }
}
