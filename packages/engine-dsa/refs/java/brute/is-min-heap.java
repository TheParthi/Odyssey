import java.util.*;

class Solution {
    public boolean solve(int[] nums) {
        for (int j = 1; j < nums.length; j++) {
            int a = (j - 1) >> 1;
            while (a >= 0) {
                if (nums[a] > nums[j]) return false;
                a = a == 0 ? -1 : (a - 1) >> 1;
            }
        }
        return true;
    }
}
