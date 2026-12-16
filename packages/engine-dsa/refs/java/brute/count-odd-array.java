import java.util.*;

class Solution {
    public int solve(int[] nums) {
        return (int) Arrays.stream(nums).filter(x -> x % 2 == 1).count();
    }
}
