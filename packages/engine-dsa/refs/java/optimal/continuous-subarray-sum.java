import java.util.*;

class Solution {
    public boolean solve(int[] nums, int k) {
        Map<Integer, Integer> first = new HashMap<>();
        first.put(0, -1);
        int rem = 0;
        for (int i = 0; i < nums.length; i++) {
            rem = (rem + nums[i]) % k;
            Integer f = first.get(rem);
            if (f == null) first.put(rem, i);
            else if (i - f >= 2) return true;
        }
        return false;
    }
}
