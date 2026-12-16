import java.util.*;

class Solution {
    public int solve(int[] nums) {
        HashMap<Integer, Integer> freq = new HashMap<>();
        for (int x : nums) freq.merge(x, 1, Integer::sum);
        int k = 0;
        while (freq.get(nums[k]) != 2) k++;
        return nums[k];
    }
}
