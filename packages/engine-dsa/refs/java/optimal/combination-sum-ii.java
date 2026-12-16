import java.util.*;

class Solution {
    private final List<int[]> out = new ArrayList<>();
    private final List<Integer> picked = new ArrayList<>();
    private int[] a;

    public int[][] solve(int[] candidates, int target) {
        a = candidates.clone();
        Arrays.sort(a);
        go(0, target);
        return out.toArray(new int[0][]);
    }

    private void go(int start, int left) {
        if (left == 0) {
            out.add(picked.stream().mapToInt(Integer::intValue).toArray());
            return;
        }
        for (int i = start; i < a.length; i++) {
            if (i > start && a[i] == a[i - 1]) continue;
            if (a[i] > left) break;
            picked.add(a[i]);
            go(i + 1, left - a[i]);
            picked.remove(picked.size() - 1);
        }
    }
}
