import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        int[] a = nums.clone();
        Arrays.sort(a);
        Set<List<Integer>> seen = new HashSet<>();
        List<int[]> out = new ArrayList<>();
        for (long mask = 0; mask < (1L << a.length); mask++) {
            List<Integer> pick = new ArrayList<>();
            for (int k = 0; k < a.length; k++) if (((mask >> k) & 1) == 1) pick.add(a[k]);
            if (seen.add(pick)) out.add(pick.stream().mapToInt(Integer::intValue).toArray());
        }
        return out.toArray(new int[0][]);
    }
}
