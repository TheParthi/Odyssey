import java.util.*;

class Solution {
    private boolean isPalindrome(int x) {
        String bits = Integer.toBinaryString(x);
        return bits.equals(new StringBuilder(bits).reverse().toString());
    }

    public int[] solve(int[] nums) {
        int[] ans = new int[nums.length];
        for (int i = 0; i < nums.length; i++) {
            int x = nums[i], d = 0;
            boolean found = false;
            while (!found) {
                if (x - d >= 1 && isPalindrome(x - d)) found = true;
                else if (isPalindrome(x + d)) found = true;
                else d++;
            }
            ans[i] = d;
        }
        return ans;
    }
}
