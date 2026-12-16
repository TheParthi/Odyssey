import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        Set<String> seen = new HashSet<>();
        List<int[]> out = new ArrayList<>();
        for (int i = 0; i < nums.length; i++) {
            Set<Long> between = new HashSet<>();
            for (int j = i + 1; j < nums.length; j++) {
                long third = -(long) nums[i] - nums[j];
                if (between.contains(third)) {
                    int[] tri = { nums[i], nums[j], (int) third };
                    Arrays.sort(tri);
                    if (seen.add(Arrays.toString(tri))) out.add(tri);
                }
                between.add((long) nums[j]);
            }
        }
        return out.toArray(new int[0][]);
    }
}
