import java.util.*;

class Solution {
    public String solve(int[] nums) {
        int[] a = nums.clone();
        Arrays.sort(a);
        long diff = 0;
        for (int t = 0; t < a.length; t++) {
            int x = a[a.length - 1 - t];
            if (t % 2 == 0 && x % 2 == 0) diff += x;
            else if (t % 2 == 1 && x % 2 != 0) diff -= x;
        }
        return diff > 0 ? "First" : diff < 0 ? "Second" : "Draw";
    }
}
