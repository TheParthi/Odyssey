import java.util.*;

class Solution {
    public int solve(int[] nums, int target) {
        List<Integer> rest = new ArrayList<>();
        for (int x : nums) rest.add(x);
        int count = 0;
        int at = rest.indexOf(target);
        while (at != -1) {
            rest.remove(at);
            count++;
            at = rest.indexOf(target);
        }
        return count;
    }
}
