import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        Set<String> seen = new HashSet<>();
        List<int[]> out = new ArrayList<>();
        int n = nums.length;
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++)
                for (int k = j + 1; k < n; k++)
                    if ((long) nums[i] + nums[j] + nums[k] == 0) {
                        int[] tri = { nums[i], nums[j], nums[k] };
                        Arrays.sort(tri);
                        if (seen.add(Arrays.toString(tri))) out.add(tri);
                    }
        return out.toArray(new int[0][]);
    }
}
