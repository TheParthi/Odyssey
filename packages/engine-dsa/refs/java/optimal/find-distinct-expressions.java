import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        Set<Integer> reach = new HashSet<>();
        reach.add(nums[0]);
        for (int i = 1; i < nums.length; i++) {
            Set<Integer> next = new HashSet<>();
            for (int v : reach) {
                next.add(v + nums[i]);
                next.add(v - nums[i]);
            }
            reach = next;
        }
        int[] r = new int[reach.size()];
        int k = 0;
        for (int v : reach) r[k++] = v;
        Arrays.sort(r);
        return r;
    }
}
