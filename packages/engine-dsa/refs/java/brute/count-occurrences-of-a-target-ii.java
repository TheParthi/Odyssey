import java.util.*;

class Solution {
    private int target;

    private int count(int[] list) {
        if (list.length == 0) return 0;
        int here = list[0] == target ? 1 : 0;
        int rest = count(Arrays.copyOfRange(list, 1, list.length));
        return here + rest;
    }

    public int solve(int[] nums, int target) {
        this.target = target;
        return count(nums);
    }
}
