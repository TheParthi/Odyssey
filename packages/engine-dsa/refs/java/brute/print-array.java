import java.util.*;

class Solution {
    public String solve(int[] nums) {
        String text = "";
        for (int i = 0; i < nums.length; i++) {
            if (i > 0) text = text + " ";
            text = text + nums[i];
        }
        return text;
    }
}
