import java.util.*;

class Solution {
    private Map<Integer, Integer> value = new HashMap<>();
    private int total;

    private void walk(int key, int sum) {
        if (!value.containsKey(key)) return;
        int here = sum + value.get(key);
        int left = (key / 10 + 1) * 10 + 2 * (key % 10) - 1;
        int right = left + 1;
        if (!value.containsKey(left) && !value.containsKey(right)) { total += here; return; }
        walk(left, here);
        walk(right, here);
    }

    public int solve(int[] nums) {
        value.clear(); total = 0;
        for (int code : nums) value.put(code / 10, code % 10);
        walk(nums[0] / 10, 0);
        return total;
    }
}
