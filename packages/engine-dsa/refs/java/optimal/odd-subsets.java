import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        int odd = -1;
        for (int j = 0; j < nums.length; j++) if ((nums[j] & 1) == 1) { odd = j; break; }
        if (odd == -1) return new int[0][];
        int[] rest = new int[nums.length - 1];
        for (int j = 0, t = 0; j < nums.length; j++) if (j != odd) rest[t++] = nums[j];
        List<int[]> result = new ArrayList<>();
        for (int mask = 0; mask < (1 << rest.length); mask++) {
            int parity = 0;
            List<Integer> pick = new ArrayList<>();
            for (int i = 0; i < rest.length; i++)
                if (((mask >> i) & 1) == 1) { parity ^= rest[i] & 1; pick.add(rest[i]); }
            if (parity == 0) pick.add(nums[odd]);
            result.add(pick.stream().mapToInt(Integer::intValue).toArray());
        }
        return result.toArray(new int[0][]);
    }
}
