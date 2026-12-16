import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int count = Math.max(0, nums.length - k + 1);
        int[] res = new int[count];
        for (int i = 0; i + k <= nums.length; i++) {
            Set<Integer> seen = new HashSet<>();
            for (int j = i; j < i + k; j++) seen.add(nums[j]);
            int mex = 0;
            while (seen.contains(mex)) mex++;
            res[i] = mex;
        }
        return res;
    }
}
