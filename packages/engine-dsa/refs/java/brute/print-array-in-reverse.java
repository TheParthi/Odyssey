import java.util.*;

class Solution {
    private String show(int[] list) {
        if (list.length == 1) return String.valueOf(list[0]);
        int last = list[list.length - 1];
        String rest = show(Arrays.copyOf(list, list.length - 1));
        return last + " " + rest;
    }

    public String solve(int[] nums) {
        return show(nums);
    }
}
