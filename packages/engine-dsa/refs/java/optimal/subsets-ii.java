import java.util.*;

class Solution {
    private final List<int[]> out = new ArrayList<>();
    private final List<Integer> picked = new ArrayList<>();
    private int[] a;

    public int[][] solve(int[] nums) {
        a = nums.clone();
        Arrays.sort(a);
        go(0);
        return out.toArray(new int[0][]);
    }

    private void go(int start) {
        out.add(picked.stream().mapToInt(Integer::intValue).toArray());
        for (int i = start; i < a.length; i++) {
            if (i > start && a[i] == a[i - 1]) continue;
            picked.add(a[i]);
            go(i + 1);
            picked.remove(picked.size() - 1);
        }
    }
}
