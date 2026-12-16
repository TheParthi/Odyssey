import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        List<Integer> temp = new ArrayList<>();
        for (int x : nums) if (x != 0) temp.add(x);
        for (int i = 0; i < nums.length; i++) nums[i] = i < temp.size() ? temp.get(i) : 0;
        return nums;
    }
}
