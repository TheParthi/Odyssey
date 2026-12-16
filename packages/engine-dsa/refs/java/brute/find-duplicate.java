import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int[] s = nums.clone();
        Arrays.sort(s);
        int i = 1;
        while (s[i] != s[i - 1]) i++;
        return s[i];
    }
}
