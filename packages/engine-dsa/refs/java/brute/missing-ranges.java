import java.util.*;

class Solution {
    public int[][] solve(int[] nums, int lower, int upper) {
        Set<Integer> present = new HashSet<>();
        for (int x : nums) present.add(x);
        List<int[]> out = new ArrayList<>();
        Long start = null;
        for (long x = lower; x <= upper; x++) {
            boolean has = present.contains((int) x);
            if (!has && start == null) start = x;
            else if (has && start != null) { out.add(new int[] {(int) (long) start, (int) (x - 1)}); start = null; }
        }
        if (start != null) out.add(new int[] {(int) (long) start, upper});
        return out.toArray(new int[0][]);
    }
}
