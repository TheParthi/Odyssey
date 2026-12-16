import java.util.*;

class Solution {
    public boolean solve(int[] nums) {
        for (int i = 0; i < nums.length; i++)
            for (int j = i + 1; j < nums.length; j++)
                if (nums[j] < nums[i]) return false;
        return true;
    }
}
