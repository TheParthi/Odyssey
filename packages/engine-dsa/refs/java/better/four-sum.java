import java.util.*;

class Solution {
    public int[][] solve(int[] nums, int target) {
        Set<List<Integer>> seen = new HashSet<>();
        List<int[]> out = new ArrayList<>();
        int n = nums.length;
        for (int a = 0; a < n; a++)
            for (int b = a + 1; b < n; b++) {
                Set<Long> between = new HashSet<>();
                for (int d = b + 1; d < n; d++) {
                    long need = (long) target - nums[a] - nums[b] - nums[d];
                    if (between.contains(need)) {
                        int[] quad = { nums[a], nums[b], (int) need, nums[d] };
                        Arrays.sort(quad);
                        if (seen.add(Arrays.asList(quad[0], quad[1], quad[2], quad[3]))) out.add(quad);
                    }
                    between.add((long) nums[d]);
                }
            }
        return out.toArray(new int[0][]);
    }
}
