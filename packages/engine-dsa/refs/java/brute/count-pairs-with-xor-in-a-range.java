import java.util.*;

class Solution {
    public int solve(int[] nums, int low, int high) {
        int count = 0;
        for (int i = 0; i < nums.length; i++)
            for (int j = i + 1; j < nums.length; j++) {
                int x = nums[i] ^ nums[j];
                if (x >= low && x <= high) count++;
            }
        return count;
    }
}
